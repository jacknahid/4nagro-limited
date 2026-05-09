-- ============================================================
-- Egg Sales Table — Detailed egg sale records
-- Run this AFTER ducknest-schema.sql
-- ============================================================

create table if not exists egg_sales (
  id              uuid primary key default uuid_generate_v4(),
  batch_id        uuid references duck_batches(id) on delete set null,
  sale_date       date not null default current_date,

  -- Customer info
  customer_name   text not null,
  customer_type   text not null default 'retail'
                  check (customer_type in ('retail', 'wholesale', 'regular')),
  customer_phone  text,

  -- Egg details
  egg_grade       text not null default 'A'
                  check (egg_grade in ('A', 'B', 'C', 'Mixed')),
  quantity        int not null check (quantity > 0),
  rate_per_egg    decimal(8, 2) not null check (rate_per_egg > 0),
  total_amount    decimal(12, 2) not null,

  notes           text,
  transaction_id  uuid references transactions(id) on delete set null,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz default now()
);

-- Indexes
create index if not exists idx_egg_sales_batch      on egg_sales(batch_id);
create index if not exists idx_egg_sales_date       on egg_sales(sale_date desc);
create index if not exists idx_egg_sales_customer   on egg_sales(customer_name);
create index if not exists idx_egg_sales_created_by on egg_sales(created_by);

-- RLS
alter table egg_sales enable row level security;

create policy "Users manage own egg sales"
  on egg_sales for all
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());
