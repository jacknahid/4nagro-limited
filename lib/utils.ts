// Format BDT with lakhs notation (short)
export function formatBDT(n: number): string {
  if (Math.abs(n) >= 100000) return `৳${(n / 100000).toFixed(1)}L`
  if (Math.abs(n) >= 1000) return `৳${(n / 1000).toFixed(1)}K`
  return `৳${n.toLocaleString('en-IN')}`
}

// Format BDT full number
export function formatBDTFull(n: number): string {
  return `৳${Math.abs(n).toLocaleString('en-IN')}`
}

// Calculate percentage change between two values
export function pctChange(curr: number, prev: number): number {
  if (!prev) return 0
  return parseFloat(((curr - prev) / prev * 100).toFixed(1))
}

// Get current month date range (YYYY-MM-DD)
export function getCurrentMonthRange(): { from: string; to: string } {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth(), 1)
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  }
}

// Get last month date range
export function getLastMonthRange(): { from: string; to: string } {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const to = new Date(now.getFullYear(), now.getMonth(), 0)
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  }
}

// Get last 6 months for trend chart
export function getLast6MonthsRange(): { from: string; to: string } {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  return {
    from: from.toISOString().split('T')[0],
    to: now.toISOString().split('T')[0],
  }
}

// Format date for display
export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

// Division metadata lookup
export const divisionsMeta = [
  { id: 'ducknest',  icon: '🦆', color: '#F59E0B', bgLight: '#FEF3C7' },
  { id: 'dairy',     icon: '🥛', color: '#3B82F6', bgLight: '#DBEAFE' },
  { id: 'fisheries', icon: '🐟', color: '#06B6D4', bgLight: '#CFFAFE' },
  { id: 'goat',      icon: '🐐', color: '#8B5CF6', bgLight: '#EDE9FE' },
  { id: 'crops',     icon: '🌾', color: '#22C55E', bgLight: '#DCFCE7' },
] as const

export type DivisionId = typeof divisionsMeta[number]['id']

export const divisionNames = {
  en: { ducknest: 'DuckNest', dairy: 'Dairy', fisheries: 'Fisheries', goat: 'Goat Farming', crops: 'Crops' },
  bn: { ducknest: 'ডাকনেস্ট', dairy: 'ডেইরি', fisheries: 'মৎস্য', goat: 'ছাগল পালন', crops: 'ফসল' },
} as const

export function getDivisionMeta(id: string) {
  return divisionsMeta.find(d => d.id === id)
}

// Income categories per division (for modal filtering)
export const incomeCategories: Record<string, string[]> = {
  ducknest:  ['Egg Sales', 'Duck Sales', 'Other Income'],
  dairy:     ['Milk Sales', 'Other Income'],
  fisheries: ['Fish Sales', 'Other Income'],
  goat:      ['Goat Sales', 'Other Income'],
  crops:     ['Crop Sales', 'Other Income'],
}

export const expenseCategories = [
  'Feed Cost', 'Labor', 'Medicine', 'Infrastructure', 'Transport', 'Utilities', 'Other Expense',
]

// Expense category colors for pie chart
export const costColors: Record<string, string> = {
  'Feed Cost':      '#F59E0B',
  'Labor':          '#3B82F6',
  'Medicine':       '#EF4444',
  'Transport':      '#8B5CF6',
  'Utilities':      '#06B6D4',
  'Infrastructure': '#10B981',
  'Other Expense':  '#6B7280',
}
