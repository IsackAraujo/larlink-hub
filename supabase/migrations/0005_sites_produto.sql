-- Produto novo: a imobiliária digita o nome, a Larlink gera um site (/s/<slug>) e um painel dela.
-- Contas de imobiliária NÃO têm perfil no Hub: não leem nada interno (RLS por papel_atual()).

-- 1) Contas de fora do convite passam a poder existir (sem perfil, sem acesso ao Hub)
create or replace function public.criar_perfil_convidado() returns trigger
language plpgsql security definer set search_path = public as $$
declare c convites%rowtype;
begin
  select * into c from convites where email = lower(new.email);
  if found then
    insert into profiles (id, nome, papel) values (new.id, c.nome, c.papel)
    on conflict (id) do nothing;
  end if;
  return new;
end $$;

-- 2) Fecha leituras que antes valiam para qualquer usuário logado
drop policy if exists todos_select on public.profiles;
create policy todos_select on public.profiles for select to authenticated
  using (public.papel_atual() is not null or id = auth.uid());
drop policy if exists sdr_select on public.objecoes;
create policy sdr_select on public.objecoes for select to authenticated
  using (ativa and public.papel_atual() is not null);
drop policy if exists sdr_select on public.scripts;
create policy sdr_select on public.scripts for select to authenticated
  using (ativo and public.papel_atual() is not null);

-- 3) Sites gerados
create table public.sites (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  nome               text not null check (length(nome) between 2 and 80),
  cidade             text check (length(cidade) <= 80),
  uf                 char(2),
  instagram          text check (length(instagram) <= 60),
  owner_id           uuid references auth.users(id) on delete set null,
  visitas            integer not null default 0,
  agentes_interesse  text[] not null default '{}',
  criado_em          timestamptz not null default now()
);
alter table public.sites enable row level security;
create policy publico_select on public.sites for select to anon, authenticated using (true);
create policy dono_update on public.sites for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy gestao_all on public.sites for all to authenticated
  using (public.eh_gestao()) with check (public.eh_gestao());

create table public.site_leads (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null references public.sites(id) on delete cascade,
  nome       text not null check (length(nome) between 1 and 80),
  contato    text not null check (length(contato) between 5 and 80),
  interesse  text check (length(interesse) <= 500),
  criado_em  timestamptz not null default now()
);
alter table public.site_leads enable row level security;
create policy dono_select on public.site_leads for select to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.owner_id = auth.uid()));
create policy gestao_all on public.site_leads for all to authenticated
  using (public.eh_gestao()) with check (public.eh_gestao());

-- 4) Funções públicas (únicas portas de escrita para visitantes)
create function public.slugificar(p text) returns text
language sql immutable set search_path = public as $$
  select left(trim(both '-' from regexp_replace(
    lower(translate(p, 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
                       'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn')),
    '[^a-z0-9]+', '-', 'g')), 40)
$$;

create function public.buscar_imobiliarias(p_q text)
returns table (nome text, cidade text, uf text, instagram text)
language sql stable security definer set search_path = public as $$
  select * from (
    select s.nome, s.cidade, s.uf::text, s.instagram from sites s
    where length(trim(p_q)) >= 2 and s.nome ilike '%' || trim(p_q) || '%'
    union
    select l.imobiliaria, l.cidade, l.uf::text, l.instagram from leads l
    where length(trim(p_q)) >= 2 and l.imobiliaria ilike '%' || trim(p_q) || '%'
  ) r limit 6
$$;

create function public.gerar_site(p_nome text, p_cidade text default null, p_uf text default null, p_instagram text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare v_base text; v_slug text; v_n int := 1;
begin
  p_nome := trim(p_nome);
  if length(p_nome) < 2 or length(p_nome) > 80 then raise exception 'Nome inválido'; end if;
  select slug into v_slug from sites where lower(nome) = lower(p_nome) limit 1;
  if found then return v_slug; end if;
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

create function public.registrar_visita(p_slug text) returns void
language sql security definer set search_path = public as $$
  update sites set visitas = visitas + 1 where slug = p_slug
$$;

create function public.novo_lead_site(p_slug text, p_nome text, p_contato text, p_interesse text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare v_site uuid;
begin
  select id into v_site from sites where slug = p_slug;
  if not found then raise exception 'Site não encontrado'; end if;
  insert into site_leads (site_id, nome, contato, interesse)
  values (v_site, left(trim(p_nome), 80), left(trim(p_contato), 80), left(nullif(trim(p_interesse), ''), 500));
end $$;

create function public.reivindicar_site(p_slug text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if auth.uid() is null then return false; end if;
  update sites set owner_id = auth.uid() where slug = p_slug and owner_id is null;
  select owner_id into v_owner from sites where slug = p_slug;
  return v_owner = auth.uid();
end $$;

revoke execute on function public.buscar_imobiliarias(text), public.gerar_site(text, text, text, text),
  public.registrar_visita(text), public.novo_lead_site(text, text, text, text), public.reivindicar_site(text) from public;
grant execute on function public.buscar_imobiliarias(text), public.gerar_site(text, text, text, text),
  public.registrar_visita(text), public.novo_lead_site(text, text, text, text) to anon, authenticated;
grant execute on function public.reivindicar_site(text) to authenticated;
