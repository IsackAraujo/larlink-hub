-- Operação do produto: contato do dono do site, limites contra abuso e objeções iniciais.

-- 1) Quem reivindicou o painel (para a Larlink conseguir falar com ele)
alter table public.sites add column if not exists owner_email text;

create or replace function public.reivindicar_site(p_slug text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if auth.uid() is null then return false; end if;
  update sites set owner_id = auth.uid(), owner_email = auth.jwt() ->> 'email'
  where slug = p_slug and owner_id is null;
  select owner_id into v_owner from sites where slug = p_slug;
  return v_owner = auth.uid();
end $$;

-- 2) Cotas por chave (ex.: IP do visitante) em janelas de tempo
create table if not exists public.cotas (
  chave   text not null,
  janela  timestamptz not null,
  n       integer not null default 0,
  primary key (chave, janela)
);
alter table public.cotas enable row level security; -- sem políticas: só funções acessam

create or replace function public.consumir_cota(p_chave text, p_max int, p_seg int) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_janela timestamptz := to_timestamp(floor(extract(epoch from now()) / p_seg) * p_seg); v_n int;
begin
  if p_chave is null or length(p_chave) > 120 or p_max < 1 or p_seg < 1 then return false; end if;
  insert into cotas (chave, janela, n) values (p_chave, v_janela, 1)
  on conflict (chave, janela) do update set n = cotas.n + 1
  returning n into v_n;
  delete from cotas where janela < now() - interval '1 day';
  return v_n <= p_max;
end $$;
revoke execute on function public.consumir_cota(text, int, int) from public;
grant execute on function public.consumir_cota(text, int, int) to anon, authenticated;

-- 3) Tetos no próprio banco (valem mesmo se alguém chamar as funções direto)
create or replace function public.gerar_site(p_nome text, p_cidade text default null, p_uf text default null, p_instagram text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare v_base text; v_slug text; v_n int := 1;
begin
  p_nome := trim(p_nome);
  if length(p_nome) < 2 or length(p_nome) > 80 then raise exception 'Nome inválido'; end if;
  select slug into v_slug from sites where lower(nome) = lower(p_nome) limit 1;
  if found then return v_slug; end if;
  if (select count(*) from sites where criado_em > now() - interval '1 hour') >= 120 then
    raise exception 'Muitos sites gerados agora. Tente em alguns minutos.';
  end if;
  v_base := coalesce(nullif(public.slugificar(p_nome), ''), 'imobiliaria');
  if length(v_base) < 2 then v_base := v_base || '-imob'; end if;
  v_slug := v_base;
  while exists (select 1 from sites where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := left(v_base, 36) || '-' || v_n;
  end loop;
  insert into sites (slug, nome, cidade, uf, instagram)
  values (v_slug, p_nome, left(nullif(trim(p_cidade), ''), 80), upper(left(nullif(trim(p_uf), ''), 2)), left(nullif(trim(p_instagram), ''), 60));
  return v_slug;
end $$;

create or replace function public.novo_lead_site(p_slug text, p_nome text, p_contato text, p_interesse text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare v_site uuid;
begin
  select id into v_site from sites where slug = p_slug;
  if not found then raise exception 'Site não encontrado'; end if;
  -- mesmo contato em 10 minutos: ignora (clique duplo, reenvio)
  if exists (select 1 from site_leads where site_id = v_site and contato = left(trim(p_contato), 80)
             and criado_em > now() - interval '10 minutes') then return; end if;
  if (select count(*) from site_leads where site_id = v_site and criado_em > now() - interval '1 hour') >= 40 then
    raise exception 'Limite de contatos por hora atingido';
  end if;
  insert into site_leads (site_id, nome, contato, interesse)
  values (v_site, left(trim(p_nome), 80), left(trim(p_contato), 80), left(nullif(trim(p_interesse), ''), 500));
end $$;

-- 4) Objeções iniciais (a gestão edita depois)
insert into public.objecoes (titulo, categoria, como_responder) values
  ('Está caro', 'preco',
   'Compare com o custo de um lead perdido: se a IA salvar uma venda por ano, ela já se pagou várias vezes. Ofereça o teste de 7 dias e combine uma métrica (leads respondidos, visitas marcadas) para decidir com dados.'),
  ('Agora não é o momento', 'timing',
   'Pergunte o que muda daqui a 3 meses. Lead chega todo dia, inclusive agora. Proponha começar pequeno: só o atendimento fora do horário comercial, sem mexer no que já funciona.'),
  ('Meus corretores já atendem', 'produto',
   'Ótimo: a IA não substitui o corretor, entrega o lead qualificado e com visita marcada. Pergunte quanto tempo leva hoje para responder um lead às 22h ou no domingo.'),
  ('Cliente não gosta de falar com robô', 'confianca',
   'Mostre uma conversa real no celular dele durante a reunião. A IA responde em segundos, no tom da imobiliária, e passa para o corretor quando o cliente quer. O que o cliente odeia é esperar.'),
  ('Já uso outro sistema / CRM', 'concorrente',
   'A Larlink não troca o CRM: ela atende antes e entrega o lead pronto no que vocês já usam. Pergunte o que o sistema atual faz quando chega mensagem às 2h da manhã.'),
  ('Preciso falar com meu sócio', 'timing',
   'Ofereça uma call curta com os dois e mande antes um resumo de uma página com o que vai mudar e quanto custa. Marque data e hora antes de desligar.'),
  ('Não confio em IA com meus clientes', 'confianca',
   'Explique o controle: as respostas seguem as regras da casa, tudo fica registrado no painel e a imobiliária pode pausar a qualquer momento. Comece pelo teste e acompanhem juntos as conversas.'),
  ('Vou pensar', 'outro',
   'Pergunte o que exatamente falta para decidir: preço, prazo ou confiança. Resolva esse ponto na hora ou marque o próximo contato com data.');
