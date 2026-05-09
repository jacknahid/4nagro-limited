export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      divisions: {
        Row: Division
        Insert: Omit<Division, 'created_at'>
        Update: Partial<Omit<Division, 'id' | 'created_at'>>
        Relationships: []
      }
      transaction_categories: {
        Row: TransactionCategory
        Insert: Omit<TransactionCategory, 'id' | 'created_at'>
        Update: Partial<Omit<TransactionCategory, 'id' | 'created_at'>>
        Relationships: []
      }
      transactions: {
        Row: Transaction
        Insert: Omit<Transaction, 'id' | 'created_at' | 'divisions'>
        Update: Partial<Omit<Transaction, 'id' | 'created_at' | 'divisions'>>
        Relationships: []
      }
      duck_batches: {
        Row: DuckBatch
        Insert: Omit<DuckBatch, 'id' | 'created_at'>
        Update: Partial<Omit<DuckBatch, 'id' | 'created_at'>>
        Relationships: []
      }
      egg_production: {
        Row: EggProduction
        Insert: Omit<EggProduction, 'id' | 'created_at' | 'duck_batches'>
        Update: Partial<Omit<EggProduction, 'id' | 'created_at' | 'duck_batches'>>
        Relationships: []
      }
      egg_sales: {
        Row: EggSale
        Insert: Omit<EggSale, 'id' | 'created_at' | 'duck_batches'>
        Update: Partial<Omit<EggSale, 'id' | 'created_at' | 'duck_batches'>>
        Relationships: []
      }
      inventory_items: {
        Row: InventoryItem
        Insert: Omit<InventoryItem, 'id' | 'created_at' | 'medicine_details' | 'stock_in' | 'stock_out' | 'current_stock'>
        Update: Partial<Omit<InventoryItem, 'id' | 'created_at' | 'medicine_details' | 'stock_in' | 'stock_out' | 'current_stock'>>
        Relationships: []
      }
      inventory_movements: {
        Row: InventoryMovement
        Insert: Omit<InventoryMovement, 'id' | 'created_at' | 'inventory_items'>
        Update: Partial<Omit<InventoryMovement, 'id' | 'created_at' | 'inventory_items'>>
        Relationships: []
      }
      medicine_details: {
        Row: MedicineDetail
        Insert: Omit<MedicineDetail, 'id' | 'created_at'>
        Update: Partial<Omit<MedicineDetail, 'id' | 'created_at'>>
        Relationships: []
      }
      cash_accounts: {
        Row: CashAccount
        Insert: Omit<CashAccount, 'id' | 'created_at' | 'current_balance'>
        Update: Partial<Omit<CashAccount, 'id' | 'created_at' | 'current_balance'>>
        Relationships: []
      }
      cash_transactions: {
        Row: CashTransaction
        Insert: Omit<CashTransaction, 'id' | 'created_at' | 'cash_accounts'>
        Update: Partial<Omit<CashTransaction, 'id' | 'created_at' | 'cash_accounts'>>
        Relationships: []
      }
    }
    Views: {
      monthly_summaries: {
        Row: MonthlySummary
        Relationships: []
      }
    }
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// ============================================================
// Core Data Models
// ============================================================

export interface Division {
  id: string
  name_en: string
  name_bn: string
  icon: string
  color: string
  bg_light: string
  created_at: string
}

export interface TransactionCategory {
  id: string
  division_id: string | null
  name_en: string
  name_bn: string
  type: 'income' | 'expense'
  created_at: string
}

export interface Transaction {
  id: string
  division_id: string
  category_id: string | null
  category_name: string | null
  type: 'income' | 'expense'
  amount: number
  transaction_date: string
  notes: string | null
  receipt_url: string | null
  created_by: string | null
  created_at: string
  // Joined from divisions
  divisions?: Division
}

export interface MonthlySummary {
  division_id: string
  month: string
  revenue: number
  expenses: number
  net: number
}

// ============================================================
// UI / Component Types
// ============================================================

export interface DivisionFinancials {
  divisionId: string
  revenue: number
  expenses: number
  net: number
  lastRevenue: number
  lastExpenses: number
  lastNet: number
}

export interface TrendDataPoint {
  month: string
  monthBn: string
  revenue: number
  expenses: number
}

export interface CostBreakdownItem {
  name: string
  nameBn: string
  value: number
  color: string
}

export interface TransactionFormData {
  division_id: string
  type: 'income' | 'expense'
  category_name: string
  amount: string
  notes: string
  transaction_date: string
  receipt_url: string
}

// ============================================================
// DuckNest — Duck Batch & Egg Production
// ============================================================

export interface DuckBatch {
  id: string
  name: string
  breed: string
  acquisition_date: string
  initial_count: number
  current_count: number
  acquisition_cost: number
  status: 'active' | 'closed'
  notes: string | null
  created_by: string | null
  created_at: string
}

export interface EggProduction {
  id: string
  batch_id: string
  production_date: string
  total_eggs: number
  broken_eggs: number
  notes: string | null
  created_by: string | null
  created_at: string
  // joined
  duck_batches?: { name: string }
}

export interface EggSale {
  id: string
  batch_id: string | null
  sale_date: string
  customer_name: string
  customer_type: 'retail' | 'wholesale' | 'regular' | null
  customer_phone: string | null
  egg_grade: 'A' | 'B' | 'C' | 'Mixed' | null
  quantity: number
  rate_per_egg: number
  total_amount: number
  notes: string | null
  transaction_id: string | null
  created_by: string | null
  created_at: string
  // joined
  duck_batches?: { name: string }
}

// ============================================================
// Inventory Management
// ============================================================

export interface InventoryItem {
  id: string
  name: string
  category: 'feed' | 'medicine' | 'tool' | 'accessory' | 'other'
  unit: string
  division_id: string | null
  notes: string | null
  created_by: string | null
  created_at: string
  // joined
  medicine_details?: MedicineDetail
  // computed
  stock_in?: number
  stock_out?: number
  current_stock?: number
}

export interface InventoryMovement {
  id: string
  item_id: string
  movement_type: 'purchase' | 'usage' | 'adjustment' | 'loss'
  quantity: number
  unit_cost: number | null
  total_cost: number | null
  movement_date: string
  division_id: string | null
  notes: string | null
  created_by: string | null
  created_at: string
  // joined
  inventory_items?: { name: string; unit: string; category: string }
}

export interface MedicineDetail {
  id: string
  item_id: string
  supplier: string | null
  batch_number: string | null
  expiry_date: string | null
  dosage_info: string | null
  target_division: string | null
  next_due_date: string | null
  created_by: string | null
  created_at: string
}

export interface CashAccount {
  id: string
  name: string
  account_type: 'petty_cash' | 'bank' | 'bkash' | 'nagad' | 'other'
  provider: string | null
  account_number: string | null
  opening_balance: number
  notes: string | null
  created_by: string | null
  created_at: string
  // computed
  current_balance?: number
}

export interface CashTransaction {
  id: string
  account_id: string
  transaction_type: 'credit' | 'debit'
  amount: number
  category: string | null
  description: string
  transaction_date: string
  division_id: string | null
  created_by: string | null
  created_at: string
  // joined
  cash_accounts?: { name: string; account_type: string }
}

export type PeriodFilter = 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'all'

export interface TransactionFilters {
  divisionId: string
  type: 'all' | 'income' | 'expense'
  search: string
  dateFrom: string
  dateTo: string
}
