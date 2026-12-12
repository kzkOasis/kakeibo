-- 借金の返済管理
-- 残高 = 借入額 + 手動修正額 - 紐づいた返済(transactions.debt_id)の合計

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  principal integer not null check (principal > 0),
  adjustment integer not null default 0,
  monthly_payment integer not null default 0 check (monthly_payment >= 0),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index debts_household on public.debts (household_id, created_at);

alter table public.debts enable row level security;
create policy "household debts" on public.debts
  for all using (household_id = public.my_household_id()) with check (household_id = public.my_household_id());

alter table public.transactions
  add column debt_id uuid references public.debts(id) on delete set null;

create index transactions_debt on public.transactions (debt_id) where debt_id is not null;
