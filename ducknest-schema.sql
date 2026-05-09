-- ============================================================
-- DuckNest Extension — Duck Batches & Egg Production
-- Run this in Supabase SQL Editor AFTER the main schema.sql
-- ============================================================

-- Duck Batches (Flock Management)
create table if not exists duck_batches (
  id               uuid primary key default uuid_generate_v4(),
  name             text not null,
  breed            text not null default 'Khaki Campbell',
  acquisition_date date not null default current_date,
  initial_count    int not null check (initial_count > 0),
  current_count    int not null check (current_count >= 0),
  acquisition_cost decimal(12, 2) not null default 0,
  status           text not null default 'active' check (status in ('active', 'closed')),
  notes            text,
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz default now()
);

-- Egg Production (Daily Log)
create table if not exists egg_production (
  id              uuid primary key default uuid_generate_v4(),
  batch_id        uuid not null references duck_batches(id) on delete cascade,
  production_date date not null default current_date,
  total_eggs      int not null default 0 check (total_eggs >= 0),
  broken_eggs     int not null default 0 check (broken_eggs >= 0),
  notes           text,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz default now(),
  constraint unique_batch_date unique(batch_id, production_date)
);

-- Indexes for performance
create index if not exists idx_duck_batches_created_by on duck_batches(created_by);
create index if not exists idx_duck_batches_status on duck_batches(status);
create index if not exists idx_egg_production_batch on egg_production(batch_id);
create index if not exists idx_egg_production_date on egg_production(production_date desc);
create index if not exists idx_egg_production_created_by on egg_production(created_by);

-- Row Level Security
alter table duck_batches enable row level security;
alter table egg_production enable row level security;

-- Policies: users manage their own data
create policy "Users manage own duck batches"
  on duck_batches for all
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy "Users manage own egg production"
  on egg_production for all
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- ============================================================
-- Sample Data (remove for production)
-- Replace 'YOUR-USER-UUID' with your auth.users uuid
-- ============================================================
-- insert into duck_batches (name, breed, acquisition_date, initial_count, current_count, acquisition_cost, created_by) values
--   ('Batch A — Khaki Campbell', 'Khaki Campbell', '2026-01-15', 150, 148, 18000, 'YOUR-USER-UUID'),
--   ('Batch B — Desi Duck',      'Desi Duck',      '2026-02-10', 80,  79,  9600,  'YOUR-USER-UUID');
