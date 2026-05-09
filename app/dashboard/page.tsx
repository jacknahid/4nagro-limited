'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ClipboardList } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { translations } from '@/lib/translations'
import {
  formatBDTFull,
  pctChange,
  getCurrentMonthRange,
  getLastMonthRange,
  getLast6MonthsRange,
  divisionsMeta,
  costColors,
} from '@/lib/utils'
import AppShell from '@/components/AppShell'
import StatCards from '@/components/StatCards'
import DivisionCards from '@/components/DivisionCards'
import TrendChart from '@/components/TrendChart'
import CostBreakdownChart from '@/components/CostBreakdownChart'
import TransactionTable from '@/components/TransactionTable'
import AddTransactionModal from '@/components/AddTransactionModal'
import type { Language } from '@/lib/translations'
import type { Transaction, DivisionFinancials, TrendDataPoint, CostBreakdownItem } from '@/types'

const MONTH_LABELS: Record<string, { en: string; bn: string }> = {
  '01': { en: 'Jan', bn: 'জানু' }, '02': { en: 'Feb', bn: 'ফেব্রু' },
  '03': { en: 'Mar', bn: 'মার্চ' }, '04': { en: 'Apr', bn: 'এপ্রি' },
  '05': { en: 'May', bn: 'মে' }, '06': { en: 'Jun', bn: 'জুন' },
  '07': { en: 'Jul', bn: 'জুলা' }, '08': { en: 'Aug', bn: 'আগস্ট' },
  '09': { en: 'Sep', bn: 'সেপ্ট' }, '10': { en: 'Oct', bn: 'অক্টো' },
  '11': { en: 'Nov', bn: 'নভে' }, '12': { en: 'Dec', bn: 'ডিসে' },
}

const COST_BN: Record<string, string> = {
  'Feed Cost': 'খাদ্য', 'Labor': 'শ্রমিক', 'Medicine': 'ওষুধ',
  'Transport': 'পরিবহন', 'Utilities': 'ইউটিলিটি', 'Infrastructure': 'অবকাঠামো',
  'Other Expense': 'অন্যান্য',
}

export default function DashboardPage() {
  const [lang, setLang] = useState<Language>('en')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const [revenue, setRevenue] = useState(0)
  const [expenses, setExpenses] = useState(0)
  const [lastRevenue, setLastRevenue] = useState(0)
  const [lastExpenses, setLastExpenses] = useState(0)
  const [divFinancials, setDivFinancials] = useState<DivisionFinancials[]>([])
  const [trendData, setTrendData] = useState<TrendDataPoint[]>([])
  const [costData, setCostData] = useState<CostBreakdownItem[]>([])
  const [recentTx, setRecentTx] = useState<Transaction[]>([])
  const [alerts, setAlerts] = useState<{ name: string; dueDate: string; daysLeft: number; dosage: string }[]>([])

  const router = useRouter()
  const supabase = createClient()

  // Listen for language changes from AppShell
  useEffect(() => {
    const saved = localStorage.getItem('4n-lang') as Language | null
    if (saved === 'bn' || saved === 'en') setLang(saved)

    const handler = (e: Event) => {
      setLang((e as CustomEvent<Language>).detail)
    }
    window.addEventListener('langChange', handler)
    return () => window.removeEventListener('langChange', handler)
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)

    // Auth check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const thisMonth = getCurrentMonthRange()
    const lastMonth = getLastMonthRange()
    const sixMonths = getLast6MonthsRange()

    // Current month transactions
    const { data: thisTx } = await supabase
      .from('transactions')
      .select('*')
      .gte('transaction_date', thisMonth.from)
      .lte('transaction_date', thisMonth.to)
      .order('transaction_date', { ascending: false })

    // Last month transactions
    const { data: lastTx } = await supabase
      .from('transactions')
      .select('amount, type, division_id')
      .gte('transaction_date', lastMonth.from)
      .lte('transaction_date', lastMonth.to)

    // 6-month trend
    const { data: trendTx } = await supabase
      .from('transactions')
      .select('amount, type, transaction_date')
      .gte('transaction_date', sixMonths.from)
      .lte('transaction_date', sixMonths.to)

    const allThisTx = (thisTx ?? []) as Transaction[]
    const allLastTx = (lastTx ?? []) as Transaction[]
    const allTrendTx = (trendTx ?? []) as Transaction[]

    // Totals
    const rev = allThisTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const exp = allThisTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const lRev = allLastTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const lExp = allLastTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

    setRevenue(rev)
    setExpenses(exp)
    setLastRevenue(lRev)
    setLastExpenses(lExp)

    // Per-division financials
    const divFin: DivisionFinancials[] = divisionsMeta.map((d) => {
      const dRev = allThisTx.filter(t => t.type === 'income' && t.division_id === d.id).reduce((s, t) => s + Number(t.amount), 0)
      const dExp = allThisTx.filter(t => t.type === 'expense' && t.division_id === d.id).reduce((s, t) => s + Number(t.amount), 0)
      const ldRev = allLastTx.filter(t => t.type === 'income' && t.division_id === d.id).reduce((s, t) => s + Number(t.amount), 0)
      const ldExp = allLastTx.filter(t => t.type === 'expense' && t.division_id === d.id).reduce((s, t) => s + Number(t.amount), 0)
      return { divisionId: d.id, revenue: dRev, expenses: dExp, net: dRev - dExp, lastRevenue: ldRev, lastExpenses: ldExp, lastNet: ldRev - ldExp }
    })
    setDivFinancials(divFin)

    // Trend data by month
    const monthMap: Record<string, { revenue: number; expenses: number }> = {}
    allTrendTx.forEach((tx) => {
      const d = new Date(tx.transaction_date + 'T00:00:00')
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!monthMap[key]) monthMap[key] = { revenue: 0, expenses: 0 }
      if (tx.type === 'income') monthMap[key].revenue += Number(tx.amount)
      else monthMap[key].expenses += Number(tx.amount)
    })

    const trend: TrendDataPoint[] = Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, vals]) => {
        const monthNum = key.split('-')[1]
        return {
          month: MONTH_LABELS[monthNum]?.en ?? monthNum,
          monthBn: MONTH_LABELS[monthNum]?.bn ?? monthNum,
          ...vals,
        }
      })
    setTrendData(trend)

    // Cost breakdown
    const catMap: Record<string, number> = {}
    allThisTx.filter(t => t.type === 'expense').forEach((tx) => {
      const cat = tx.category_name ?? 'Other Expense'
      catMap[cat] = (catMap[cat] ?? 0) + Number(tx.amount)
    })
    const breakdown: CostBreakdownItem[] = Object.entries(catMap)
      .sort(([, a], [, b]) => b - a)
      .map(([name, value]) => ({
        name,
        nameBn: COST_BN[name] ?? name,
        value,
        color: costColors[name] ?? '#6B7280',
      }))
    setCostData(breakdown)

    // Recent 8 transactions
    setRecentTx(allThisTx.slice(0, 8))

    // Medicine/vaccine schedule alerts
    const todayStr = new Date().toISOString().split('T')[0]
    const { data: medDetails } = await supabase
      .from('medicine_details')
      .select('*, inventory_items!inner(name)')
      .not('next_due_date', 'is', null)
      .order('next_due_date', { ascending: true })
      .limit(6)

    const alertList = (medDetails ?? [])
      .map((md: any) => {
        const diff = Math.ceil((new Date(md.next_due_date + 'T00:00:00').getTime() - new Date(todayStr + 'T00:00:00').getTime()) / 86400000)
        return { name: md.inventory_items?.name ?? '?', dueDate: md.next_due_date, daysLeft: diff, dosage: md.dosage_info ?? '' }
      })
      .filter((a: any) => a.daysLeft <= 7) // Only show within 7 days
    setAlerts(alertList)

    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const handleDeleteTx = async (tx: Transaction) => {
    if (tx.category_name === 'Egg Sales') {
      await supabase.from('egg_sales').delete().eq('transaction_id', tx.id)
    }
    await supabase.from('transactions').delete().eq('id', tx.id)
    await loadData()
  }

  const l = translations[lang]
  const net = revenue - expenses

  return (
    <AppShell>
      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a2e1a', letterSpacing: '-0.02em' }}>
          {l.overview}
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#9ca39c' }}>{l.thisMonth}</p>
      </div>

      {loading ? (
        <div style={{ color: '#9ca39c', fontSize: 14, padding: 32 }}>{l.loading}</div>
      ) : (
        <>
          <StatCards
            revenue={revenue}
            expenses={expenses}
            net={net}
            lastRevenue={lastRevenue}
            lastExpenses={lastExpenses}
            lastNet={lastRevenue - lastExpenses}
            lang={lang}
          />

          <DivisionCards financials={divFinancials} lang={lang} />

          {/* Charts row */}
          <div style={{ display: 'flex', gap: 20, marginBottom: 24, flexWrap: 'wrap' }}>
            <TrendChart data={trendData} lang={lang} />
            <CostBreakdownChart data={costData} lang={lang} />
          </div>

          {/* Quick action + Alerts row */}
          <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
            {/* Go to Daily Log */}
            <button
              onClick={() => router.push('/daily-log')}
              style={{
                flex: '1 1 220px', minHeight: 80, display: 'flex', alignItems: 'center', gap: 14,
                padding: '16px 20px', borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit',
                background: 'linear-gradient(135deg, #22C55E, #16a34a)', color: '#fff',
                border: 'none', boxShadow: '0 4px 12px rgba(34,197,94,0.3)', transition: 'all 0.15s',
              }}
              onMouseOver={e => (e.currentTarget.style.transform = 'translateY(-1px)')}
              onMouseOut={e => (e.currentTarget.style.transform = 'none')}
            >
              <ClipboardList size={28} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {lang === 'en' ? '📋 Open Daily Log' : '📋 দৈনিক লগ খুলুন'}
                </div>
                <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>
                  {lang === 'en' ? 'Log feed, medicine & eggs' : 'খাদ্য, ওষুধ ও ডিম লগ করুন'}
                </div>
              </div>
            </button>

            {/* Medicine/vaccine alerts */}
            {alerts.length > 0 && (
              <div style={{
                flex: '2 1 300px', background: '#fff', borderRadius: 14, padding: '14px 18px',
                border: '1px solid #e8ede8', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
              }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1a2e1a', marginBottom: 10 }}>
                  💊 {lang === 'en' ? 'Medicine & Vaccine Alerts' : 'ওষুধ ও টিকা সতর্কতা'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {alerts.map((a, i) => {
                    const isOverdue = a.daysLeft < 0
                    const isDueToday = a.daysLeft === 0
                    return (
                      <div key={i} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '6px 10px', borderRadius: 8,
                        background: isOverdue ? '#FEF2F2' : isDueToday ? '#FFFBEB' : '#fafcfa',
                      }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#1a2e1a' }}>{a.name}</span>
                        <span style={{
                          fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
                          background: isOverdue ? '#FEE2E2' : isDueToday ? '#FEF3C7' : '#F0FDF4',
                          color: isOverdue ? '#DC2626' : isDueToday ? '#92400E' : '#166534',
                          border: `1px solid ${isOverdue ? '#FECACA' : isDueToday ? '#FDE68A' : '#BBF7D0'}`,
                        }}>
                          {isOverdue
                            ? (lang === 'en' ? 'OVERDUE' : 'বিলম্বিত')
                            : isDueToday
                              ? (lang === 'en' ? 'DUE TODAY' : 'আজ দিতে হবে')
                              : `${a.daysLeft}d`}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Recent transactions */}
          <TransactionTable
            transactions={recentTx}
            lang={lang}
            title={l.recentTransactions}
            onAddClick={() => setShowModal(true)}
            onDelete={handleDeleteTx}
          />

          {recentTx.length > 0 && (
            <div style={{ marginTop: 12, textAlign: 'right' }}>
              <button
                onClick={() => router.push('/transactions')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#22C55E',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '4px 0',
                  fontFamily: 'inherit',
                }}
              >
                {l.viewAll} →
              </button>
            </div>
          )}
        </>
      )}

      {showModal && (
        <AddTransactionModal
          lang={lang}
          onClose={() => setShowModal(false)}
          onSuccess={loadData}
        />
      )}
    </AppShell>
  )
}
