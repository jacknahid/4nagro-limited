# 4N Agro Limited — Farm Management System

A production-ready Next.js 14 + Supabase farm management dashboard for 4N Agro Limited, supporting Bengali/English toggle and BDT currency formatting.

---

## Tech Stack

- **Next.js 14** (App Router, TypeScript)
- **Supabase** (Auth + PostgreSQL + Row Level Security)
- **Recharts** — charts
- **Lucide React** — icons
- **Tailwind CSS** — utility styling (minimal use; inline styles match design precisely)

---

## Quick Start

### 1. Create a Supabase Project

1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Click **New Project** → choose your org → name it `4n-agro`
3. Wait for provisioning (~1 min)

### 2. Run the Database Schema

1. In your Supabase project, go to **SQL Editor**
2. Open `schema.sql` from this repo
3. Paste the entire content and click **Run**
4. This creates: `divisions`, `transaction_categories`, `transactions` tables + RLS policies + seed data

### 3. Set Up Authentication

1. In Supabase → **Authentication** → **Users** → **Add User**
2. Enter your email and password (e.g. `admin@4nagro.com`)
3. This is the account you'll use to log in

### 4. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Then edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

Get these from: **Supabase Dashboard → Settings → API**

### 5. Install Dependencies & Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

---

## Seeding Sample Transactions (Optional)

After logging in and noting your User UUID (Supabase → Authentication → Users → click your user → copy UUID):

1. Open `schema.sql` and find the commented-out `INSERT` block at the bottom
2. Replace `'YOUR-USER-UUID'` with your actual UUID
3. Run that block in SQL Editor

---

## Project Structure

```
4n/
├── app/
│   ├── layout.tsx              # Root layout with fonts
│   ├── page.tsx                # Redirects to /dashboard
│   ├── globals.css             # Global styles
│   ├── login/page.tsx          # Auth page
│   ├── dashboard/page.tsx      # Main dashboard
│   ├── division/[slug]/page.tsx # Per-division detail
│   └── transactions/page.tsx   # Full transaction list + filters
├── components/
│   ├── AppShell.tsx            # Sidebar + main layout wrapper
│   ├── Sidebar.tsx             # Fixed nav sidebar
│   ├── LanguageToggle.tsx      # EN/BN switcher button
│   ├── StatCards.tsx           # Revenue / Expenses / Net P/L cards
│   ├── DivisionCards.tsx       # Division performance grid
│   ├── TrendChart.tsx          # 6-month revenue vs expense line chart
│   ├── CostBreakdownChart.tsx  # Expense donut chart
│   ├── TransactionTable.tsx    # Reusable transaction table
│   ├── AddTransactionModal.tsx # Add transaction modal
│   └── DivisionDetail.tsx      # Division-specific stats + bar chart
├── lib/
│   ├── supabase/client.ts      # Browser Supabase client
│   ├── supabase/server.ts      # Server Supabase client
│   ├── translations.ts         # Full EN/BN translations object
│   └── utils.ts                # formatBDT, date helpers, division metadata
├── types/
│   └── index.ts                # TypeScript interfaces + Database type
├── middleware.ts               # Auth guard for all routes
├── schema.sql                  # Full DB schema + RLS + seed data
├── .env.local.example          # Environment variable template
└── README.md
```

---

## Features

| Feature | Description |
|---|---|
| **Dashboard** | Company-wide revenue, expenses, net P/L with trend chart and cost breakdown |
| **Division Pages** | Per-division stats (DuckNest, Dairy, Fisheries, Goat, Crops) with bar chart |
| **Transactions** | Full list with search, division/type/date filters |
| **Add Transaction** | Modal accessible from any page; saves to Supabase |
| **Bengali/English** | Toggle in sidebar; persisted in localStorage |
| **BDT Formatting** | ৳ symbol with lakhs (L) / thousands (K) shorthand |
| **Auth** | Supabase email/password; middleware protects all routes |
| **RLS** | Users only see/edit their own transactions |

---

## Design Reference

Colors match the attached `4n-agro-farm-management.jsx`:
- Sidebar: `#1a3a2a → #0f2818` (gradient)
- Background: `#F8FAF5`
- Accent green: `#22C55E`
- Cards: `#fff` with `1px solid #e8ede8` border

---

## Build for Production

```bash
npm run build
npm start
```
