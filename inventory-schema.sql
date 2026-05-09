-- ============================================================
-- 4N Agro Limited — Inventory Management Schema
-- Run this in Supabase SQL Editor
-- Requires: schema.sql and ducknest-schema.sql already run
-- ============================================================

-- ── 1. INVENTORY ITEMS (Master Catalog) ─────────────────────
create table if not exists inventory_items (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  category     text not null
               check (category in ('feed', 'medicine', 'tool', 'accessory', 'other')),
  unit         text not null default 'kg',   -- kg, L, piece, pack, bag, bottle, vial
  division_id  text references divisions(id) on delete set null,  -- null = shared/company-wide
  notes        text,
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz default now()
);

-- ── 2. INVENTORY MOVEMENTS (Purchases IN / Usage OUT) ────────
create table if not exists inventory_movements (
  id              uuid primary key default uuid_generate_v4(),
  item_id         uuid not null references inventory_items(id) on delete cascade,
  movement_type   text not null
                  check (movement_type in ('purchase', 'usage', 'adjustment', 'loss')),
  quantity        decimal(12, 2) not null check (quantity > 0),
  unit_cost       decimal(10, 2),          -- cost per unit (for purchases)
  total_cost      decimal(12, 2),          -- total amount spent
  movement_date   date not null default current_date,
  division_id     text references divisions(id) on delete set null,
  notes           text,                    -- e.g. "Batch A daily use", "Invoice #123"
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz default now()
);

-- ── 3. MEDICINE DETAILS (Extended info per medicine item) ────
create table if not exists medicine_details (
  id              uuid primary key default uuid_generate_v4(),
  item_id         uuid not null references inventory_items(id) on delete cascade,
  supplier        text,
  batch_number    text,
  expiry_date     date,
  dosage_info     text,                    -- e.g. "1ml per 10 ducks, subcutaneous"
  target_division text references divisions(id) on delete set null,
  next_due_date   date,                    -- next vaccination / dosing date
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz default now(),
  constraint unique_medicine_item unique(item_id)
);

-- ── 4. CASH ACCOUNTS ─────────────────────────────────────────
create table if not exists cash_accounts (
  id              uuid primary key default uuid_generate_v4(),
  name            text not null,           -- e.g. "Farm Petty Cash", "Dutch-Bangla Bank"
  account_type    text not null
                  check (account_type in ('petty_cash', 'bank', 'bkash', 'nagad', 'other')),
  provider        text,                    -- bank name, etc.
  account_number  text,
  opening_balance decimal(14, 2) not null default 0,
  notes           text,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz default now()
);

-- ── 5. CASH TRANSACTIONS ─────────────────────────────────────
create table if not exists cash_transactions (
  id               uuid primary key default uuid_generate_v4(),
  account_id       uuid not null references cash_accounts(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('credit', 'debit')),
  amount           decimal(14, 2) not null check (amount > 0),
  category         text,                   -- Feed Purchase, Salary, Egg Sale Income, etc.
  description      text not null,
  transaction_date date not null default current_date,
  division_id      text references divisions(id) on delete set null,
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz default now()
);

-- ── INDEXES ──────────────────────────────────────────────────
create index if not exists idx_inv_items_category    on inventory_items(category);
create index if not exists idx_inv_items_division    on inventory_items(division_id);
create index if not exists idx_inv_items_created_by  on inventory_items(created_by);

create index if not exists idx_inv_movements_item    on inventory_movements(item_id);
create index if not exists idx_inv_movements_date    on inventory_movements(movement_date desc);
create index if not exists idx_inv_movements_type    on inventory_movements(movement_type);
create index if not exists idx_inv_movements_by      on inventory_movements(created_by);

create index if not exists idx_med_details_item      on medicine_details(item_id);
create index if not exists idx_med_details_expiry    on medicine_details(expiry_date);

create index if not exists idx_cash_accounts_by      on cash_accounts(created_by);
create index if not exists idx_cash_tx_account       on cash_transactions(account_id);
create index if not exists idx_cash_tx_date          on cash_transactions(transaction_date desc);
create index if not exists idx_cash_tx_by            on cash_transactions(created_by);

-- ── ROW LEVEL SECURITY ────────────────────────────────────────
alter table inventory_items    enable row level security;
alter table inventory_movements enable row level security;
alter table medicine_details   enable row level security;
alter table cash_accounts      enable row level security;
alter table cash_transactions  enable row level security;

-- inventory_items
create policy "Users manage own inventory items"
  on inventory_items for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- inventory_movements
create policy "Users manage own inventory movements"
  on inventory_movements for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- medicine_details
create policy "Users manage own medicine details"
  on medicine_details for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- cash_accounts
create policy "Users manage own cash accounts"
  on cash_accounts for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- cash_transactions
create policy "Users manage own cash transactions"
  on cash_transactions for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());
