-- Mon argent : total des opérations par compte (01/12).
-- Le solde affiché = accounts.balance (départ) + lignes de budget + opérations.
-- Le navigateur ne peut pas relire des milliers d'opérations (limite de 1000
-- lignes par requête) : la base fait la somme. `security_invoker` : la vue
-- applique la RLS de money_transactions, chacun ne voit que ses comptes.
-- ADDITIVE : une vue neuve, rien d'autre ne change.
create or replace view public.money_account_totals
with (security_invoker = true) as
  select account_id, sum(amount)::numeric(14, 2) as total, count(*)::int as n
  from public.money_transactions
  where account_id is not null
  group by account_id;

grant select on public.money_account_totals to authenticated;
