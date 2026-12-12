-- Portal de funis (acesso por token, só Isack e Pedro).
-- O portal não usa login do Supabase: o servidor confere o token e lê com a service role.
-- Por isso as tabelas têm RLS ligada e nenhuma política: anon e authenticated não leem nada.

-- Anúncios por dia e por anúncio. O n8n grava os do Meta (fonte meta_api).
create table public.anuncios (
  id            uuid primary key default gen_random_uuid(),
  dia           date not null,
  canal         text not null default 'meta' check (canal in ('meta','google','youtube','tiktok','linkedin','x')),
  chave         text not null,           -- ad_id do Meta, ou o nome do anúncio em minúsculas
  campanha      text not null default 'Sem campanha',
  anuncio       text,
  gasto         numeric(12,2) not null default 0 check (gasto >= 0),
  impressoes    integer not null default 0 check (impressoes >= 0),
  cliques       integer not null default 0 check (cliques >= 0),
  conversas     integer not null default 0 check (conversas >= 0),
  fonte         text not null default 'manual' check (fonte in ('manual','meta_api')),
  atualizado_em timestamptz not null default now(),
  unique (dia, canal, chave)
);
create index on public.anuncios (dia desc);

create table public.funis (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null check (length(trim(nome)) between 1 and 60),
  posicao   integer not null default 0,
  criado_em timestamptz not null default now()
);

-- fonte: de onde vem o número da etapa. 'manual' = registrado no portal;
-- meta_* = soma da tabela anuncios por campanha.
create table public.funil_etapas (
  id       uuid primary key default gen_random_uuid(),
  funil_id uuid not null references public.funis(id) on delete cascade,
  posicao  integer not null,
  nome     text not null check (length(trim(nome)) between 1 and 40),
  fonte    text not null default 'manual' check (fonte in ('manual','meta_impressoes','meta_cliques','meta_conversas')),
  unique (funil_id, posicao)
);

-- Quantas pessoas chegaram à etapa, por campanha e dia (registro manual).
create table public.funil_registros (
  id            uuid primary key default gen_random_uuid(),
  etapa_id      uuid not null references public.funil_etapas(id) on delete cascade,
  campanha      text not null default 'Sem campanha' check (length(trim(campanha)) between 1 and 60),
  dia           date not null default current_date,
  quantidade    integer not null check (quantidade >= 0),
  atualizado_em timestamptz not null default now(),
  unique (etapa_id, campanha, dia)
);

alter table public.anuncios        enable row level security;
alter table public.funis           enable row level security;
alter table public.funil_etapas    enable row level security;
alter table public.funil_registros enable row level security;

-- Funis iniciais
with f as (
  insert into public.funis (nome, posicao) values ('Anúncios Meta', 0), ('Comercial', 1) returning id, nome
)
insert into public.funil_etapas (funil_id, posicao, nome, fonte)
select f.id, e.posicao, e.nome, e.fonte
from f
join (values
  ('Anúncios Meta', 0, 'Viram o anúncio', 'meta_impressoes'),
  ('Anúncios Meta', 1, 'Clicaram',        'meta_cliques'),
  ('Anúncios Meta', 2, 'Chamaram no WhatsApp', 'meta_conversas'),
  ('Anúncios Meta', 3, 'Reunião',         'manual'),
  ('Anúncios Meta', 4, 'Cliente',         'manual'),
  ('Comercial',     0, 'Lead qualificado','manual'),
  ('Comercial',     1, 'Reunião',         'manual'),
  ('Comercial',     2, 'Proposta',        'manual'),
  ('Comercial',     3, 'Teste',           'manual'),
  ('Comercial',     4, 'Cliente',         'manual')
) as e(funil, posicao, nome, fonte) on e.funil = f.nome;

-- Idealizze (primeiro cliente) passou por todas as etapas do Comercial.
insert into public.funil_registros (etapa_id, campanha, dia, quantidade)
select e.id, 'Indicação', '2026-12-11', 1
from public.funil_etapas e join public.funis f on f.id = e.funil_id
where f.nome = 'Comercial';
