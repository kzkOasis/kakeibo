-- 家計簿アプリ 初期スキーマ
-- 1つの「世帯(household)」を家族で共有する。金額はすべて円の整数。

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'わが家',
  created_at timestamptz not null default now()
);

create table public.members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now(),
  primary key (household_id, user_id),
  unique (user_id) -- 1人1世帯(最初の版はシンプルに)
);

create table public.invites (
  household_id uuid not null references public.households(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  primary key (household_id, email)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  kind text not null check (kind in ('expense', 'income')),
  name text not null,
  monthly_budget integer not null default 0 check (monthly_budget >= 0),
  sort_order integer not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  kind text not null check (kind in ('expense', 'income')),
  amount integer not null check (amount > 0),
  occurred_on date not null default current_date,
  memo text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index transactions_household_date on public.transactions (household_id, occurred_on desc);
create index categories_household on public.categories (household_id, kind, sort_order);

-- 自分が属する世帯ID
create or replace function public.my_household_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select household_id from public.members where user_id = auth.uid()
$$;

alter table public.households enable row level security;
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

create policy "own household" on public.households
  for all using (id = public.my_household_id()) with check (id = public.my_household_id());
create policy "same household members" on public.members
  for select using (household_id = public.my_household_id());
create policy "update own member row" on public.members
  for update using (user_id = auth.uid()) with check (household_id = public.my_household_id());
create policy "household invites" on public.invites
  for all using (household_id = public.my_household_id()) with check (household_id = public.my_household_id());
create policy "household categories" on public.categories
  for all using (household_id = public.my_household_id()) with check (household_id = public.my_household_id());
create policy "household transactions" on public.transactions
  for all using (household_id = public.my_household_id()) with check (household_id = public.my_household_id());

-- 初回ログイン時: 招待があればその世帯に参加、なければ新しい世帯を既定カテゴリ付きで作る
create or replace function public.join_or_create_household(p_display_name text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_household uuid;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;

  select household_id into v_household from members where user_id = v_uid;
  if v_household is not null then
    return v_household;
  end if;

  select lower(email) into v_email from auth.users where id = v_uid;

  select household_id into v_household from invites
    where lower(email) = v_email order by created_at limit 1;

  if v_household is not null then
    delete from invites where lower(email) = v_email;
  else
    insert into households default values returning id into v_household;
    insert into categories (household_id, kind, name, monthly_budget, sort_order) values
      (v_household, 'expense', '食費', 60000, 10),
      (v_household, 'expense', '日用品', 10000, 20),
      (v_household, 'expense', '住居', 0, 30),
      (v_household, 'expense', '水道光熱', 15000, 40),
      (v_household, 'expense', '通信', 10000, 50),
      (v_household, 'expense', '交通', 10000, 60),
      (v_household, 'expense', '教育', 0, 70),
      (v_household, 'expense', '医療', 5000, 80),
      (v_household, 'expense', '娯楽・外食', 15000, 90),
      (v_household, 'expense', 'その他', 10000, 100),
      (v_household, 'income', '給与', 0, 10),
      (v_household, 'income', 'その他収入', 0, 20);
  end if;

  insert into members (household_id, user_id, display_name)
    values (v_household, v_uid, coalesce(nullif(trim(p_display_name), ''), split_part(v_email, '@', 1)));

  return v_household;
end;
$$;

revoke all on function public.join_or_create_household(text) from public, anon;
grant execute on function public.join_or_create_household(text) to authenticated;
revoke all on function public.my_household_id() from public, anon;
grant execute on function public.my_household_id() to authenticated;
