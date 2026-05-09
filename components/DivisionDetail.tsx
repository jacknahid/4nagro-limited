'use client'

import { useState, useEffect, useCallback } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { formatBDTFull, getDivisionMeta, divisionNames, getCurrentMonthRange, getLastMonthRange, getLast6MonthsRange } from '@/lib/utils'
import { translations } from '@/lib/translations'
import TransactionTable from './TransactionTable'
import AddTransactionModal from './AddTransactionModal'
import type { Language } from '@/lib/translations'
import type { Transaction, TrendDataPoint } from '@/types'

interface DivisionDetailProps {
  divisionId: string
  lang: Language
}

interface DivisionStats {
  revenue: number
  expenses: number
  lastRevenue: number
  lastExpenses: number
}

export default function DivisionDetail({ divisionId, lang }: DivisionDetailProps) {
  const l = translations[lang]
  const divMeta = getDivisionMeta(divisionId)
  const divName = divMeta ? divisionNames[lang][divisionId as keyof typeof divisionNames.en] : divisionId

  const [stats, setStats] = useState<DivisionStats>({ revenue: 0, expenses: 0, lastRevenue: 0, lastExpenses: 0 })
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [trendData, setTrendData] = useState<TrendDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const supabase = createClient()

  const loadData = useCallback(async () => {
    setLoading(true)
    const thisMonth = getCurrentMonthRange()
    const lastMonth = getLastMonthRange()
    const sixMonths = getLast6MonthsRange()

    // This month stats
    const { data: thisTx } = await supabase
      .from('transactions')
      .select('*')
      .eq('division_id', divisionId)
      .gte('transaction_date', thisMonth.from)
      .lte('transaction_date', thisMonth.to)
      .order('transaction_date', { ascending: false })

    // Last month stats
    const { data: lastTx } = await supabase
      .from('transactions')
      .select('amount, type')
      .eq('division_id', divisionId)
      .gte('transaction_date', lastMonth.from)
      .lte('transaction_date', lastMonth.to)

    // Trend data (6 months)
    const { data: trendTx } = await supabase
      .from('transactions')
      .select('amount, type, transaction_date')
      .eq('division_id', divisionId)
      .gte('transaction_date', sixMonths.from)
      .lte('transaction_date', sixMonths.to)

    // Compute stats
    const revenue = (thisTx ?? []).filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expenses = (thisTx ?? []).filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const lastRevenue = (lastTx ?? []).filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const lastExpenses = (lastTx ?? []).filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

    setStats({ revenue, expenses, lastRevenue, lastExpenses })
    setTransactions((thisTx ?? []) as Transaction[])

    // Build trend data by month
    const monthMap: Record<string, { revenue: number; expenses: number }> = {}
    ;(trendTx ?? []).forEach((tx) => {
      const d = new Date(tx.transaction_date + 'T00:00:00')
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!monthMap[key]) monthMap[key] = { revenue: 0, expenses: 0 }
      if (tx.type === 'income') monthMap[key].revenue += Number(tx.amount)
      else monthMap[key].expenses += Number(tx.amount)
    })

    const monthLabels: Record<string, { en: string; bn: string }> = {
      '01': { en: 'Jan', bn: 'জানু' }, '02': { en: 'Feb', bn: 'ফেব্রু' },
      '03': { en: 'Mar', bn: 'মার্চ' }, '04': { en: 'Apr', bn: 'এপ্রি' },
      '05': { en: 'May', bn: 'মে' }, '06': { en: 'Jun', bn: 'জুন' },
      '07': { en: 'Jul', bn: 'জুলা' }, '08': { en: 'Aug', bn: 'আগস্ট' },
      '09': { en: 'Sep', bn: 'সেপ্ট' }, '10': { en: 'Oct', bn: 'অক্টো' },
      '11': { en: 'Nov', bn: 'নভে' }, '12': { en: 'Dec', bn: 'ডিসে' },
    }

    const trend: TrendDataPoint[] = Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, vals]) => {
        const monthNum = key.split('-')[1]
        return {
          month: monthLabels[monthNum]?.en ?? monthNum,
          monthBn: monthLabels[monthNum]?.bn ?? monthNum,
          ...vals,
        }
      })

    setTrendData(trend)
    setLoading(false)
  }, [divisionId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleDelete = async (tx: Transaction) => {
    // If it's an egg sale, also delete the linked egg_sales record
    if (tx.category_name === 'Egg Sales') {
      await supabase.from('egg_sales').delete().eq('transaction_id', tx.id)
    }
    await supabase.from('transactions').delete().eq('id', tx.id)
    await loadData()
  }

  const net = stats.revenue - stats.expenses
  const margin = stats.revenue > 0 ? ((net / stats.revenue) * 100).toFixed(1) : '0.0'

  if (!divMeta) return <div style={{ color: '#9ca39c', padding: 32 }}>Division not found</div>

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: divMeta.bgLight,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 28,
          }}
        >
          {divMeta.icon}
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#1a2e1a' }}>{divName}</h2>
          <span style={{ fontSize: 13, color: '#6b7b6b' }}>
            {l.financialSummary} — {l.thisMonth}
          </span>
        </div>
      </div>

      {loading ? (
        <div style={{ color: '#9ca39c', padding: 32, fontSize: 14 }}>{l.loading}</div>
      ) : (
        <>
          {/* Stat cards */}
          <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
            <StatCard
              accent={divMeta.color}
              label={l.revenue}
              value={formatBDTFull(stats.revenue)}
              sub={`${l.lastMonth}: ${formatBDTFull(stats.lastRevenue)}`}
            />
            <StatCard
              accent="#EF4444"
              label={l.expenses}
              value={formatBDTFull(stats.expenses)}
              sub={`${l.lastMonth}: ${formatBDTFull(stats.lastExpenses)}`}
            />
            <div
              style={{
                background: '#fff',
                borderRadius: 16,
                padding: 20,
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                border: '1px solid #e8ede8',
                borderLeft: `4px solid ${net >= 0 ? '#22C55E' : '#EF4444'}`,
                flex: 1,
                minWidth: 200,
              }}
            >
              <div style={{ fontSize: 12, color: '#6b7b6b', marginBottom: 6 }}>{l.netPL}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: net >= 0 ? '#166534' : '#991B1B' }}>
                {net >= 0 ? '+' : '-'}{formatBDTFull(Math.abs(net))}
              </div>
              <div style={{ fontSize: 12, color: '#9ca39c', marginTop: 6 }}>
                {l.profitMargin}: {margin}%
              </div>
            </div>
          </div>

          {/* Bar chart */}
          {trendData.length > 0 && (
            <div
              style={{
                background: '#fff',
                borderRadius: 16,
                padding: 24,
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                border: '1px solid #e8ede8',
                marginBottom: 24,
              }}
            >
              <h3 style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>
                {l.revenueVsExpense}
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trendData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8ede8" vertical={false} />
                  <XAxis
                    dataKey={lang === 'en' ? 'month' : 'monthBn'}
                    tick={{ fontSize: 12, fill: '#6b7b6b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#6b7b6b' }}
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v: number) => [formatBDTFull(v)]}
                    contentStyle={{ borderRadius: 10, fontSize: 13, border: '1px solid #e8ede8' }}
                  />
                  <Bar dataKey="revenue" fill={divMeta.color} radius={[6, 6, 0, 0]} name={l.revenue} />
                  <Bar dataKey="expenses" fill="#EF4444" radius={[6, 6, 0, 0]} name={l.expenses} opacity={0.75} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Transactions */}
          <TransactionTable
            transactions={transactions}
            lang={lang}
            title={l.transactions}
            showDivision={false}
            onAddClick={() => setShowModal(true)}
            addButtonColor={divMeta.color}
            onDelete={handleDelete}
          />
        </>
      )}

      {showModal && (
        <AddTransactionModal
          lang={lang}
          defaultDivisionId={divisionId}
          onClose={() => setShowModal(false)}
          onSuccess={loadData}
        />
      )}
    </div>
  )
}

function StatCard({ accent, label, value, sub }: { accent: string; label: string; value: string; sub: string }) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 16,
        padding: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        border: '1px solid #e8ede8',
        borderLeft: `4px solid ${accent}`,
        flex: 1,
        minWidth: 200,
      }}
    >
      <div style={{ fontSize: 12, color: '#6b7b6b', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: '#1a2e1a' }}>{value}</div>
      <div style={{ fontSize: 12, color: '#9ca39c', marginTop: 6 }}>{sub}</div>
    </div>
  )
}
