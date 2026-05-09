-- 4N Agro Limited — Farm Management System
-- Run this in your Supabase SQL Editor

-- ============================================================
-- EXTENSIONS
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- DIVISIONS
-- ============================================================
create table if not exists divisions (
  id          text primary key,
  name_en     text not null,
  name_bn     text not null,
  icon        text not null,
  color       text not null,
  bg_light    text not null,
  created_at  timestamptz default now()
);

-- Seed divisions
insert into divisions (id, name_en, name_bn, icon, color, bg_light) values
  ('ducknest',  'DuckNest',     'ডাকনেস্ট',    '🦆', '#F59E0B', '#FEF3C7'),
  ('dairy',     'Dairy',        'ডেইরি',        '🥛', '#3B82F6', '#DBEAFE'),
  ('fisheries', 'Fisheries',    'মৎস্য',        '🐟', '#06B6D4', '#CFFAFE'),
  ('goat',      'Goat Farming', 'ছাগল পালন',    '🐐', '#8B5CF6', '#EDE9FE'),
  ('crops',     'Crops',        'ফসল',          '🌾', '#22C55E', '#DCFCE7')
on conflict (id) do nothing;

-- ============================================================
-- TRANSACTION CATEGORIES
-- ============================================================
create table if not exists transaction_categories (
  id          uuid primary key default uuid_generate_v4(),
  division_id text references divisions(id) on delete set null,
  name_en     text not null,
  name_bn     text not null,
  type        text not null check (type in ('income', 'expense')),
  created_at  timestamptz default now()
);

-- Income categories
insert into transaction_categories (division_id, name_en, name_bn, type) values
  -- DuckNest income
  ('ducknest', 'Egg Sales',   'ডিম বিক্রি',    'income'),
  ('ducknest', 'Duck Sales',  'হাঁস বিক্রি',   'income'),
  -- Dairy income
  ('dairy',    'Milk Sales',  'দুধ বিক্রি',    'income'),
  -- Fisheries income
  ('fisheries','Fish Sales',  'মাছ বিক্রি',    'income'),
  -- Goat income
  ('goat',     'Goat Sales',  'ছাগল বিক্রি',   'income'),
  -- Crops income
  ('crops',    'Crop Sales',  'ফসল বিক্রি',    'income'),
  -- Shared income
  (null,       'Other Income','অন্যান্য আয়',   'income');

-- Expense categories (shared across divisions)
insert into transaction_categories (division_id, name_en, name_bn, type) values
  (null, 'Feed Cost',      'খাদ্য খরচ',    'expense'),
  (null, 'Labor',          'শ্রমিক',        'expense'),
  (null, 'Medicine',       'ওষুধ/টিকা',    'expense'),
  (null, 'Infrastructure', 'অবকাঠামো',     'expense'),
  (null, 'Transport',      'পরিবহন',        'expense'),
  (null, 'Utilities',      'ইউটিলিটি',     'expense'),
  (null, 'Other Expense',  'অন্যান্য ব্যয়', 'expense');

-- ============================================================
-- TRANSACTIONS
-- ============================================================
create table if not exists transactions (
  id               uuid primary key default uuid_generate_v4(),
  division_id      text not null references divisions(id) on delete restrict,
  category_id      uuid references transaction_categories(id) on delete set null,
  category_name    text,                         -- denormalized for display
  type             text not null check (type in ('income', 'expense')),
  amount           decimal(12, 2) not null check (amount > 0),
  transaction_date date not null default current_date,
  notes            text,
  receipt_url      text,
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz default now()
);

-- Index for fast queries
create index if not exists idx_transactions_division on transactions(division_id);
create index if not exists idx_transactions_date on transactions(transaction_date desc);
create index if not exists idx_transactions_type on transactions(type);
create index if not exists idx_transactions_created_by on transactions(created_by);

-- ============================================================
-- MONTHLY SUMMARIES VIEW
-- ============================================================
create or replace view monthly_summaries as
select
  division_id,
  date_trunc('month', transaction_date)::date as month,
  sum(case when type = 'income'  then amount else 0 end) as revenue,
  sum(case when type = 'expense' then amount else 0 end) as expenses,
  sum(case when type = 'income'  then amount else -amount end) as net
from transactions
group by division_id, date_trunc('month', transaction_date);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Enable RLS on all tables
alter table divisions              enable row level security;
alter table transaction_categories enable row level security;
alter table transactions           enable row level security;

-- Divisions: public read (authenticated)
create policy "Auth users can read divisions"
  on divisions for select
  to authenticated
  using (true);

-- Categories: public read (authenticated)
create policy "Auth users can read categories"
  on transaction_categories for select
  to authenticated
  using (true);

-- Transactions: users manage their own
create policy "Users can select own transactions"
  on transactions for select
  to authenticated
  using (created_by = auth.uid());

create policy "Users can insert own transactions"
  on transactions for insert
  to authenticated
  with check (created_by = auth.uid());

create policy "Users can update own transactions"
  on transactions for update
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy "Users can delete own transactions"
  on transactions for delete
  to authenticated
  using (created_by = auth.uid());

-- ============================================================
-- SEED SAMPLE TRANSACTIONS (optional — remove for production)
-- To use: replace 'YOUR-USER-UUID' with your actual auth.users uuid
-- ============================================================

-- insert into transactions (division_id, category_name, type, amount, transaction_date, notes, created_by) values
--   ('ducknest',  'Egg Sales',  'income',  8400,  '2026-03-31', '420 eggs @ ৳20',            'YOUR-USER-UUID'),
--   ('ducknest',  'Feed Cost',  'expense', 12500, '2026-03-31', 'Nourish Layer Feed 5 bags',  'YOUR-USER-UUID'),
--   ('dairy',     'Milk Sales', 'income',  3200,  '2026-03-30', '40L milk @ ৳80',             'YOUR-USER-UUID'),
--   ('fisheries', 'Feed Cost',  'expense', 4500,  '2026-03-30', 'Fish feed 3 bags',           'YOUR-USER-UUID'),
--   ('ducknest',  'Medicine',   'expense', 2800,  '2026-03-29', 'Duck Plague vaccine',        'YOUR-USER-UUID'),
--   ('goat',      'Goat Sales', 'income',  15000, '2026-03-29', '2 goats sold',               'YOUR-USER-UUID'),
--   ('crops',     'Labor',      'expense', 3500,  '2026-03-28', 'Harvest labor 5 workers',    'YOUR-USER-UUID'),
--   ('ducknest',  'Egg Sales',  'income',  7800,  '2026-03-28', '390 eggs @ ৳20',             'YOUR-USER-UUID'),
--   ('dairy',     'Feed Cost',  'expense', 5600,  '2026-03-27', 'Cattle feed',                'YOUR-USER-UUID'),
--   ('fisheries', 'Fish Sales', 'income',  12000, '2026-03-27', 'Tilapia 15kg',               'YOUR-USER-UUID');
