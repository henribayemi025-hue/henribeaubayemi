-- Mon argent : les OPÉRATIONS (01/12).
--
-- Beau, 01/12 : « c'est pas user friendly pour ajouter une dépense, c'est dur
-- supprimer, ajouter un compte, follow up » puis « tu dois pouvoir transférer
-- tout ce qui est dans le Google Sheet dans Mon argent, et je dois pouvoir
-- ajouter mes dépenses journalières là-bas ».
--
-- Jusqu'ici Mon argent ne connaissait que des lignes de budget mensuelles
-- (prévu / réel par catégorie). Aucune opération datée : pas de « 30/11,
-- traiteur, 25 € ». Cette table les porte.
--
-- Règles :
-- * ADDITIVE (base commune, §8 du CLAUDE.md) : une table neuve, rien n'est
--   modifié ni supprimé ailleurs. Accounting ne la lit pas.
-- * `amount` est SIGNÉ : négatif = l'argent sort du compte, positif = il entre.
--   `kind` dit ce que c'est : 'expense', 'income', ou 'transfer' (argent qui
--   passe d'un de MES comptes à un autre : il bouge les soldes mais ne compte
--   jamais comme une dépense ni une entrée).
-- * Montants tels que la personne les a saisis : aucune conversion de
--   monnaie (même règle que le reste de Mon argent).
-- * `external_id` évite les doublons quand on réimporte un relevé ou le Sheet.
-- * `source` dit d'où vient la ligne : 'manual' (tapée), 'import' (relevé,
--   Sheet), 'agent' (ajoutée par un agent) — pour qu'on sache toujours qui
--   a écrit quoi.
-- * Chacun ne voit et ne touche QUE ses lignes (RLS sur user_id).

create table if not exists public.money_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  date date not null default current_date,
  amount numeric(14, 2) not null,
  kind text not null default 'expense' check (kind in ('expense', 'income', 'transfer')),
  category text,
  label text not null default '',
  counterparty text,
  note text,
  source text not null default 'manual' check (source in ('manual', 'import', 'agent')),
  external_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists money_transactions_user_date_idx
  on public.money_transactions (user_id, date desc, created_at desc);
create index if not exists money_transactions_account_idx
  on public.money_transactions (account_id);
create unique index if not exists money_transactions_external_uniq
  on public.money_transactions (user_id, external_id) where external_id is not null;

alter table public.money_transactions enable row level security;

drop policy if exists money_tx_select on public.money_transactions;
create policy money_tx_select on public.money_transactions
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists money_tx_insert on public.money_transactions;
create policy money_tx_insert on public.money_transactions
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists money_tx_update on public.money_transactions;
create policy money_tx_update on public.money_transactions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists money_tx_delete on public.money_transactions;
create policy money_tx_delete on public.money_transactions
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.money_transactions to authenticated;

-- `updated_at` suit chaque modification.
create or replace function public.money_tx_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists money_tx_touch on public.money_transactions;
create trigger money_tx_touch before update on public.money_transactions
  for each row execute function public.money_tx_touch();
