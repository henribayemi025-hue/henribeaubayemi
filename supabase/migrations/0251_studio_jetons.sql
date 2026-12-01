-- Jetons du studio (voix off des vidéos de Finjaro, 01/12). Seule l'empreinte
-- sha256 est gardée ; aucune lecture côté navigateur (RLS sans politique).
-- Le jeton lui-même n'est pas dans le dépôt.
create table if not exists public.studio_jetons (
  empreinte text primary key,
  usage text not null default 'voix',
  expire_le timestamptz not null default now() + interval '30 days',
  created_at timestamptz not null default now()
);
alter table public.studio_jetons enable row level security;
