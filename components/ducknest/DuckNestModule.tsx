'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { formatBDTFull, getCurrentMonthRange, getLast6MonthsRange } from '@/lib/utils'
import { translations } from '@/lib/translations'
import TransactionTable from '@/components/TransactionTable'
import AddTransactionModal from '@/components/AddTransactionModal'
import AddBatchModal from './AddBatchModal'
import AddEggProductionModal from './AddEggProductionModal'
import AddEggSaleModal from './AddEggSaleModal'
import type { Language } from '@/lib/translations'
import type { Transaction, TrendDataPoint, DuckBatch, EggProduction } from '@/types'

type Tab = 'overview' | 'batches' | 'egglog' | 'financials'

const DUCK_COLOR = '#F59E0B'
const DUCK_LIGHT = '#FEF3C7'
const DUCK_DARK = '#92400E'

const MONTH_LABELS: Record<string, { en: string; bn: string }> = {
  '01': { en: 'Jan', bn: 'জানু' }, '02': { en: 'Feb', bn: 'ফেব্রু' },
  '03': { en: 'Mar', bn: 'মার্চ' }, '04': { en: 'Apr', bn: 'এপ্রি' },
  '05': { en: 'May', bn: 'মে' }, '06': { en: 'Jun', bn: 'জুন' },
  '07': { en: 'Jul', bn: 'জুলা' }, '08': { en: 'Aug', bn: 'আগস্ট' },
  '09': { en: 'Sep', bn: 'সেপ্ট' }, '10': { en: 'Oct', bn: 'অক্টো' },
  '11': { en: 'Nov', bn: 'নভে' }, '12': { en: 'Dec', bn: 'ডিসে' },
}

export default function DuckNestModule({ lang }: { lang: Language }) {
  const l = translations[lang]
  const supabase = createClient()

  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [batches, setBatches] = useState<DuckBatch[]>([])
  const [eggLogs, setEggLogs] = useState<EggProduction[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [trendData, setTrendData] = useState<TrendDataPoint[]>([])
  const [lastMonthStats, setLastMonthStats] = useState({ revenue: 0, expenses: 0 })
  const [loading, setLoading] = useState(true)
  const [showAddBatch, setShowAddBatch] = useState(false)
  const [showAddEgg, setShowAddEgg] = useState(false)
  const [showAddEggSale, setShowAddEggSale] = useState(false)
  const [showAddTx, setShowAddTx] = useState(false)
  const [filterBatch, setFilterBatch] = useState<string>('all')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      // Batches
      const { data: batchData } = await supabase
        .from('duck_batches')
        .select('*')
        .order('acquisition_date', { ascending: false })

      // Egg production (last 60 days)
      const sixtyAgo = new Date()
      sixtyAgo.setDate(sixtyAgo.getDate() - 59)
      const { data: eggData } = await supabase
        .from('egg_production')
        .select('*, duck_batches(name)')
        .gte('production_date', sixtyAgo.toISOString().split('T')[0])
        .order('production_date', { ascending: false })

      // This month transactions
      const thisMonth = getCurrentMonthRange()
      const { data: txData } = await supabase
        .from('transactions')
        .select('*')
        .eq('division_id', 'ducknest')
        .gte('transaction_date', thisMonth.from)
        .lte('transaction_date', thisMonth.to)
        .order('transaction_date', { ascending: false })

      // 6-month trend
      const sixMonths = getLast6MonthsRange()
      const { data: trendTx } = await supabase
        .from('transactions')
        .select('amount, type, transaction_date')
        .eq('division_id', 'ducknest')
        .gte('transaction_date', sixMonths.from)
        .lte('transaction_date', sixMonths.to)

      // Last month for comparison
      const now = new Date()
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
      const { data: lastTx } = await supabase
        .from('transactions')
        .select('amount, type')
        .eq('division_id', 'ducknest')
        .gte('transaction_date', lastMonthStart.toISOString().split('T')[0])
        .lte('transaction_date', lastMonthEnd.toISOString().split('T')[0])

      setBatches((batchData ?? []) as DuckBatch[])
      setEggLogs((eggData ?? []) as EggProduction[])
      setTransactions((txData ?? []) as Transaction[])
      setLastMonthStats({
        revenue: (lastTx ?? []).filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
        expenses: (lastTx ?? []).filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0),
      })

      // Build 6-month trend
      const monthMap: Record<string, { revenue: number; expenses: number }> = {}
      ;(trendTx ?? []).forEach(tx => {
        const d = new Date(tx.transaction_date + 'T00:00:00')
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        if (!monthMap[key]) monthMap[key] = { revenue: 0, expenses: 0 }
        if (tx.type === 'income') monthMap[key].revenue += Number(tx.amount)
        else monthMap[key].expenses += Number(tx.amount)
      })
      setTrendData(
        Object.entries(monthMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, vals]) => {
            const m = key.split('-')[1]
            return { month: MONTH_LABELS[m]?.en ?? m, monthBn: MONTH_LABELS[m]?.bn ?? m, ...vals }
          })
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const handleDeleteTx = async (tx: Transaction) => {
    if (tx.category_name === 'Egg Sales') {
      await supabase.from('egg_sales').delete().eq('transaction_id', tx.id)
    }
    await supabase.from('transactions').delete().eq('id', tx.id)
    await loadData()
  }

  // ─── Computed KPIs ───────────────────────────────────────
  const activeBatches = batches.filter(b => b.status === 'active')
  const totalDucks = activeBatches.reduce((s, b) => s + b.current_count, 0)

  const todayStr = new Date().toISOString().split('T')[0]
  const firstOfMonth = todayStr.substring(0, 7) + '-01'

  const todayEggs = eggLogs
    .filter(e => e.production_date === todayStr)
    .reduce((s, e) => s + e.total_eggs, 0)

  const monthLogs = eggLogs.filter(e => e.production_date >= firstOfMonth)
  const monthTotalEggs = monthLogs.reduce((s, e) => s + e.total_eggs, 0)
  const monthSellable = monthLogs.reduce((s, e) => s + (e.total_eggs - e.broken_eggs), 0)
  const monthBroken = monthLogs.reduce((s, e) => s + e.broken_eggs, 0)

  const uniqueDaysLogged = new Set(monthLogs.map(e => e.production_date)).size
  const avgDailyEggs = uniqueDaysLogged > 0 ? monthTotalEggs / uniqueDaysLogged : 0
  const productionRate =
    totalDucks > 0 && avgDailyEggs > 0
      ? Math.min(((avgDailyEggs / totalDucks) * 100), 100).toFixed(1)
      : null

  // 30-day area chart
  const chartData = Array.from({ length: 30 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (29 - i))
    const ds = d.toISOString().split('T')[0]
    const dayLogs = eggLogs.filter(e => e.production_date === ds)
    return {
      date: `${d.getMonth() + 1}/${d.getDate()}`,
      eggs: dayLogs.reduce((s, e) => s + e.total_eggs, 0),
      sellable: dayLogs.reduce((s, e) => s + (e.total_eggs - e.broken_eggs), 0),
    }
  })

  // Financials
  const revenue = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const net = revenue - expenses

  const filteredLogs = filterBatch === 'all' ? eggLogs : eggLogs.filter(e => e.batch_id === filterBatch)

  const tabs: { key: Tab; en: string; bn: string }[] = [
    { key: 'overview', en: 'Overview', bn: 'ওভারভিউ' },
    { key: 'batches', en: 'Batches', bn: 'ব্যাচ' },
    { key: 'egglog', en: 'Egg Log', bn: 'ডিম লগ' },
    { key: 'financials', en: 'Financials', bn: 'আর্থিক' },
  ]

  return (
    <div>
      {/* ─── Header ─────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: DUCK_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🦆</div>
          <div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#1a2e1a' }}>
              {lang === 'en' ? 'DuckNest' : 'ডাকনেস্ট'}
            </h2>
            <span style={{ fontSize: 13, color: '#6b7b6b' }}>
              {lang === 'en' ? 'Duck Farming Management' : 'হাঁস পালন ব্যবস্থাপনা'}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowAddEgg(true)}
            style={{ padding: '9px 16px', background: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: 10, color: '#166534', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
          >
            🥚 {lang === 'en' ? 'Log Eggs' : 'ডিম লগ'}
          </button>
          <button
            onClick={() => setShowAddEggSale(true)}
            style={{ padding: '9px 16px', background: DUCK_LIGHT, border: `1px solid ${DUCK_COLOR}`, borderRadius: 10, color: DUCK_DARK, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
          >
            💰 {lang === 'en' ? 'Egg Sale' : 'ডিম বিক্রি'}
          </button>
          <button
            onClick={() => setShowAddBatch(true)}
            style={{ padding: '9px 16px', background: DUCK_COLOR, border: 'none', borderRadius: 10, color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
          >
            + {lang === 'en' ? 'Add Batch' : 'ব্যাচ যোগ'}
          </button>
        </div>
      </div>

      {/* ─── KPI Bar ─────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 24 }}>
        <KpiCard
          icon="🦆"
          label={lang === 'en' ? 'Active Ducks' : 'সক্রিয় হাঁস'}
          value={totalDucks.toLocaleString()}
          sub={`${activeBatches.length} ${lang === 'en' ? 'active batch' : 'সক্রিয় ব্যাচ'}${activeBatches.length !== 1 ? 'es' : ''}`}
          color={DUCK_COLOR}
        />
        <KpiCard
          icon="🥚"
          label={lang === 'en' ? "Today's Eggs" : 'আজকের ডিম'}
          value={todayEggs.toLocaleString()}
          sub={lang === 'en' ? 'total collected' : 'মোট সংগ্রহ'}
          color="#22C55E"
        />
        <KpiCard
          icon="📦"
          label={lang === 'en' ? 'Month Eggs' : 'মাসের ডিম'}
          value={monthTotalEggs.toLocaleString()}
          sub={`${monthSellable.toLocaleString()} ${lang === 'en' ? 'sellable' : 'বিক্রযোগ্য'}`}
          color="#3B82F6"
        />
        <KpiCard
          icon="📈"
          label={lang === 'en' ? 'Lay Rate' : 'উৎপাদন হার'}
          value={productionRate ? `${productionRate}%` : '—'}
          sub={lang === 'en' ? 'eggs/duck/day avg' : 'ডিম/হাঁস/দিন গড়'}
          color="#8B5CF6"
        />
      </div>

      {/* ─── Tab Bar ─────────────────────────────── */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 24, borderBottom: '2px solid #e8ede8' }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '10px 22px',
              border: 'none',
              borderBottom: activeTab === tab.key ? `3px solid ${DUCK_COLOR}` : '3px solid transparent',
              background: 'none',
              color: activeTab === tab.key ? DUCK_DARK : '#6b7b6b',
              fontWeight: activeTab === tab.key ? 700 : 500,
              fontSize: 14,
              cursor: 'pointer',
              marginBottom: -2,
              transition: 'all 0.15s',
            }}
          >
            {lang === 'en' ? tab.en : tab.bn}
          </button>
        ))}
      </div>

      {/* ─── Tab Content ─────────────────────────── */}
      {loading ? (
        <div style={{ color: '#9ca39c', padding: 40, fontSize: 14, textAlign: 'center' }}>{l.loading}</div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <OverviewTab
              chartData={chartData}
              monthTotalEggs={monthTotalEggs}
              monthSellable={monthSellable}
              monthBroken={monthBroken}
              avgDailyEggs={avgDailyEggs}
              productionRate={productionRate}
              recentLogs={eggLogs.slice(0, 8)}
              batches={batches}
              lang={lang}
            />
          )}
          {activeTab === 'batches' && (
            <BatchesTab
              batches={batches}
              lang={lang}
              onAddClick={() => setShowAddBatch(true)}
              onReload={loadData}
            />
          )}
          {activeTab === 'egglog' && (
            <EggLogTab
              logs={filteredLogs}
              batches={batches}
              filterBatch={filterBatch}
              onFilterChange={setFilterBatch}
              lang={lang}
              onAddClick={() => setShowAddEgg(true)}
            />
          )}
          {activeTab === 'financials' && (
            <FinancialsTab
              transactions={transactions}
              trendData={trendData}
              revenue={revenue}
              expenses={expenses}
              net={net}
              lastRevenue={lastMonthStats.revenue}
              lastExpenses={lastMonthStats.expenses}
              lang={lang}
              onAddClick={() => setShowAddTx(true)}
              onAddEggSale={() => setShowAddEggSale(true)}
              onDelete={handleDeleteTx}
            />
          )}
        </>
      )}

      {/* ─── Modals ─────────────────────────────── */}
      {showAddBatch && (
        <AddBatchModal lang={lang} onClose={() => setShowAddBatch(false)} onSuccess={loadData} />
      )}
      {showAddEgg && (
        <AddEggProductionModal
          lang={lang}
          batches={activeBatches}
          onClose={() => setShowAddEgg(false)}
          onSuccess={loadData}
        />
      )}
      {showAddEggSale && (
        <AddEggSaleModal
          lang={lang}
          batches={activeBatches}
          onClose={() => setShowAddEggSale(false)}
          onSuccess={loadData}
        />
      )}
      {showAddTx && (
        <AddTransactionModal
          lang={lang}
          defaultDivisionId="ducknest"
          onClose={() => setShowAddTx(false)}
          onSuccess={loadData}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// KPI Card
// ─────────────────────────────────────────────────────────────
function KpiCard({ icon, label, value, sub, color }: {
  icon: string; label: string; value: string; sub: string; color: string
}) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 16,
      padding: '18px 20px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      border: '1px solid #e8ede8',
      borderTop: `4px solid ${color}`,
    }}>
      <div style={{ fontSize: 22, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontSize: 11, color: '#6b7b6b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: '#1a2e1a', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: '#9ca39c', marginTop: 4 }}>{sub}</div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Overview Tab
// ─────────────────────────────────────────────────────────────
function OverviewTab({ chartData, monthTotalEggs, monthSellable, monthBroken, avgDailyEggs, productionRate, recentLogs, batches, lang }: {
  chartData: { date: string; eggs: number; sellable: number }[]
  monthTotalEggs: number
  monthSellable: number
  monthBroken: number
  avgDailyEggs: number
  productionRate: string | null
  recentLogs: EggProduction[]
  batches: DuckBatch[]
  lang: Language
}) {
  const batchMap = Object.fromEntries(batches.map(b => [b.id, b.name]))

  return (
    <div>
      {/* 30-day production chart */}
      <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #e8ede8', marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>
          {lang === 'en' ? '30-Day Egg Production' : '৩০ দিনের ডিম উৎপাদন'}
        </h3>
        <p style={{ margin: '0 0 20px', fontSize: 12, color: '#9ca39c' }}>
          {lang === 'en' ? 'Daily total collected vs sellable' : 'দৈনিক মোট সংগ্রহ বনাম বিক্রযোগ্য'}
        </p>
        {chartData.some(d => d.eggs > 0) ? (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="eggsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={DUCK_COLOR} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={DUCK_COLOR} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="sellableGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22C55E" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ede8" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca39c' }} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca39c' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #e8ede8' }}
                formatter={(v: number, name: string) => [v, name === 'eggs' ? (lang === 'en' ? 'Total' : 'মোট') : (lang === 'en' ? 'Sellable' : 'বিক্রযোগ্য')]}
              />
              <Area type="monotone" dataKey="eggs" stroke={DUCK_COLOR} strokeWidth={2} fill="url(#eggsGrad)" dot={false} />
              <Area type="monotone" dataKey="sellable" stroke="#22C55E" strokeWidth={2} fill="url(#sellableGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca39c', fontSize: 14 }}>
            {lang === 'en' ? 'No egg production logged yet. Click "Log Eggs" to start.' : 'এখনও কোনো ডিম লগ নেই। "ডিম লগ" ক্লিক করুন।'}
          </div>
        )}
      </div>

      {/* Monthly summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 20 }}>
        {[
          { label: lang === 'en' ? 'Total Eggs' : 'মোট ডিম', value: monthTotalEggs.toLocaleString(), color: DUCK_COLOR },
          { label: lang === 'en' ? 'Sellable' : 'বিক্রযোগ্য', value: monthSellable.toLocaleString(), color: '#22C55E' },
          { label: lang === 'en' ? 'Broken' : 'ভাঙা', value: monthBroken.toLocaleString(), color: '#EF4444' },
          { label: lang === 'en' ? 'Avg Daily' : 'দৈনিক গড়', value: avgDailyEggs.toFixed(0), color: '#3B82F6' },
          { label: lang === 'en' ? 'Lay Rate' : 'উৎপাদন হার', value: productionRate ? `${productionRate}%` : '—', color: '#8B5CF6' },
        ].map(card => (
          <div key={card.label} style={{ background: '#fff', borderRadius: 14, padding: '14px 16px', border: '1px solid #e8ede8', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ fontSize: 11, color: '#9ca39c', marginBottom: 4 }}>{card.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: card.color }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Recent production log */}
      {recentLogs.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e8ede8', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <h4 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1a2e1a' }}>
            {lang === 'en' ? 'Recent Production' : 'সাম্প্রতিক উৎপাদন'}
          </h4>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e8ede8' }}>
                {[
                  lang === 'en' ? 'Date' : 'তারিখ',
                  lang === 'en' ? 'Batch' : 'ব্যাচ',
                  lang === 'en' ? 'Total' : 'মোট',
                  lang === 'en' ? 'Sellable' : 'বিক্রযোগ্য',
                  lang === 'en' ? 'Broken' : 'ভাঙা',
                ].map(h => (
                  <th key={h} style={{ padding: '6px 10px', textAlign: 'left', color: '#6b7b6b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentLogs.map(log => (
                <tr key={log.id} style={{ borderBottom: '1px solid #f0f4f0' }}>
                  <td style={{ padding: '8px 10px', color: '#1a2e1a' }}>{log.production_date}</td>
                  <td style={{ padding: '8px 10px', color: '#6b7b6b' }}>{batchMap[log.batch_id] ?? log.duck_batches?.name ?? '—'}</td>
                  <td style={{ padding: '8px 10px', fontWeight: 600, color: DUCK_DARK }}>{log.total_eggs}</td>
                  <td style={{ padding: '8px 10px', color: '#166534' }}>{log.total_eggs - log.broken_eggs}</td>
                  <td style={{ padding: '8px 10px', color: log.broken_eggs > 0 ? '#DC2626' : '#9ca39c' }}>{log.broken_eggs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Batches Tab
// ─────────────────────────────────────────────────────────────
function BatchesTab({ batches, lang, onAddClick, onReload }: {
  batches: DuckBatch[]
  lang: Language
  onAddClick: () => void
  onReload: () => void
}) {
  const supabase = createClient()
  const [editingCount, setEditingCount] = useState<string | null>(null)
  const [newCount, setNewCount] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

  const handleUpdateCount = async (batchId: string) => {
    const count = parseInt(newCount)
    if (isNaN(count) || count < 0) return
    setSavingId(batchId)
    await supabase.from('duck_batches').update({ current_count: count }).eq('id', batchId)
    setSavingId(null)
    setEditingCount(null)
    onReload()
  }

  const handleToggleStatus = async (batch: DuckBatch) => {
    const newStatus = batch.status === 'active' ? 'closed' : 'active'
    await supabase.from('duck_batches').update({ status: newStatus }).eq('id', batch.id)
    onReload()
  }

  const breeds: Record<string, string> = {
    'Khaki Campbell': '🦆',
    'Indian Runner': '🦤',
    'Desi Duck': '🐥',
    'White Pekin': '🐓',
    'Muscovy': '🦢',
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>
          {lang === 'en' ? 'Duck Batches' : 'হাঁসের ব্যাচ'} ({batches.length})
        </h3>
        <button
          onClick={onAddClick}
          style={{ padding: '8px 16px', background: DUCK_COLOR, border: 'none', borderRadius: 10, color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
        >
          + {lang === 'en' ? 'New Batch' : 'নতুন ব্যাচ'}
        </button>
      </div>

      {batches.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca39c' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🦆</div>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>
            {lang === 'en' ? 'No batches yet' : 'এখনও কোনো ব্যাচ নেই'}
          </div>
          <div style={{ fontSize: 13 }}>
            {lang === 'en' ? 'Add your first duck batch to start tracking.' : 'ট্র্যাকিং শুরু করতে প্রথম ব্যাচ যোগ করুন।'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {batches.map(batch => (
            <div
              key={batch.id}
              style={{
                background: '#fff',
                borderRadius: 16,
                padding: 20,
                border: '1px solid #e8ede8',
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                borderLeft: `4px solid ${batch.status === 'active' ? DUCK_COLOR : '#d1d5db'}`,
                opacity: batch.status === 'closed' ? 0.7 : 1,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontSize: 24 }}>{breeds[batch.breed] ?? '🦆'}</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#1a2e1a' }}>{batch.name}</div>
                    <div style={{ fontSize: 12, color: '#6b7b6b' }}>{batch.breed}</div>
                  </div>
                </div>
                <span style={{
                  fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
                  background: batch.status === 'active' ? '#DCFCE7' : '#F3F4F6',
                  color: batch.status === 'active' ? '#166534' : '#6B7280',
                }}>
                  {batch.status === 'active' ? (lang === 'en' ? 'Active' : 'সক্রিয়') : (lang === 'en' ? 'Closed' : 'বন্ধ')}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                <InfoRow label={lang === 'en' ? 'Started' : 'শুরু'} value={batch.acquisition_date} />
                <InfoRow label={lang === 'en' ? 'Initial' : 'প্রাথমিক'} value={`${batch.initial_count} ducks`} />
                <InfoRow label={lang === 'en' ? 'Cost' : 'খরচ'} value={formatBDTFull(batch.acquisition_cost)} />
              </div>

              {/* Editable current count */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#F8FAF5', borderRadius: 10, border: '1px solid #e8ede8' }}>
                <span style={{ fontSize: 12, color: '#6b7b6b', flex: 1 }}>
                  {lang === 'en' ? 'Current Count' : 'বর্তমান সংখ্যা'}
                </span>
                {editingCount === batch.id ? (
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      type="number"
                      value={newCount}
                      onChange={e => setNewCount(e.target.value)}
                      style={{ width: 70, padding: '4px 8px', border: `1px solid ${DUCK_COLOR}`, borderRadius: 6, fontSize: 13, fontWeight: 700, textAlign: 'center' }}
                      autoFocus
                    />
                    <button
                      onClick={() => handleUpdateCount(batch.id)}
                      disabled={savingId === batch.id}
                      style={{ padding: '4px 10px', background: DUCK_COLOR, border: 'none', borderRadius: 6, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      {savingId === batch.id ? '...' : '✓'}
                    </button>
                    <button
                      onClick={() => setEditingCount(null)}
                      style={{ padding: '4px 8px', background: '#e8ede8', border: 'none', borderRadius: 6, color: '#6b7b6b', fontSize: 12, cursor: 'pointer' }}
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: 16, color: '#1a2e1a' }}>{batch.current_count}</span>
                    <button
                      onClick={() => { setEditingCount(batch.id); setNewCount(String(batch.current_count)) }}
                      style={{ padding: '3px 8px', background: 'transparent', border: `1px solid #d1d5db`, borderRadius: 6, color: '#6b7b6b', fontSize: 11, cursor: 'pointer' }}
                    >
                      {lang === 'en' ? 'Edit' : 'সম্পাদনা'}
                    </button>
                  </div>
                )}
              </div>

              {batch.notes && (
                <div style={{ marginTop: 10, fontSize: 12, color: '#9ca39c', fontStyle: 'italic' }}>
                  {batch.notes}
                </div>
              )}

              <button
                onClick={() => handleToggleStatus(batch)}
                style={{
                  marginTop: 12, width: '100%', padding: '7px', border: `1px solid ${batch.status === 'active' ? '#e8ede8' : DUCK_COLOR}`,
                  borderRadius: 8, background: 'transparent', color: batch.status === 'active' ? '#9ca39c' : DUCK_DARK,
                  fontSize: 12, fontWeight: 500, cursor: 'pointer',
                }}
              >
                {batch.status === 'active'
                  ? (lang === 'en' ? 'Mark as Closed' : 'বন্ধ করুন')
                  : (lang === 'en' ? 'Reactivate Batch' : 'পুনরায় সক্রিয় করুন')
                }
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 10, color: '#9ca39c', textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{value}</div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Egg Log Tab
// ─────────────────────────────────────────────────────────────
function EggLogTab({ logs, batches, filterBatch, onFilterChange, lang, onAddClick }: {
  logs: EggProduction[]
  batches: DuckBatch[]
  filterBatch: string
  onFilterChange: (v: string) => void
  lang: Language
  onAddClick: () => void
}) {
  const batchMap = Object.fromEntries(batches.map(b => [b.id, b.name]))

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <select
          value={filterBatch}
          onChange={e => onFilterChange(e.target.value)}
          style={{ padding: '8px 14px', border: '1px solid #e8ede8', borderRadius: 10, fontSize: 13, background: '#fff', color: '#374151', flex: 1, minWidth: 180 }}
        >
          <option value="all">{lang === 'en' ? 'All Batches' : 'সব ব্যাচ'}</option>
          {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button
          onClick={onAddClick}
          style={{ padding: '8px 18px', background: DUCK_COLOR, border: 'none', borderRadius: 10, color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
        >
          🥚 {lang === 'en' ? 'Log Production' : 'উৎপাদন লগ'}
        </button>
      </div>

      {logs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca39c' }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🥚</div>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>
            {lang === 'en' ? 'No egg production logs' : 'কোনো ডিম উৎপাদন লগ নেই'}
          </div>
          <div style={{ fontSize: 13 }}>
            {lang === 'en' ? 'Start logging daily egg production to see data here.' : 'দৈনিক ডিম উৎপাদন লগ করুন।'}
          </div>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e8ede8', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8FAF5', borderBottom: '1px solid #e8ede8' }}>
                {[
                  lang === 'en' ? 'Date' : 'তারিখ',
                  lang === 'en' ? 'Batch' : 'ব্যাচ',
                  lang === 'en' ? 'Total Eggs' : 'মোট ডিম',
                  lang === 'en' ? 'Sellable' : 'বিক্রযোগ্য',
                  lang === 'en' ? 'Broken' : 'ভাঙা',
                  lang === 'en' ? 'Rate' : 'হার',
                  lang === 'en' ? 'Notes' : 'নোট',
                ].map(h => (
                  <th key={h} style={{ padding: '11px 14px', textAlign: 'left', fontWeight: 600, fontSize: 11, color: '#6b7b6b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log, i) => {
                const sellable = log.total_eggs - log.broken_eggs
                const batch = batches.find(b => b.id === log.batch_id)
                const rate = batch && batch.current_count > 0
                  ? ((log.total_eggs / batch.current_count) * 100).toFixed(0)
                  : null
                return (
                  <tr key={log.id} style={{ borderBottom: i < logs.length - 1 ? '1px solid #f0f4f0' : 'none', background: i % 2 === 1 ? '#fafcfa' : '#fff' }}>
                    <td style={{ padding: '10px 14px', color: '#374151', fontWeight: 500 }}>{log.production_date}</td>
                    <td style={{ padding: '10px 14px', color: '#6b7b6b' }}>{batchMap[log.batch_id] ?? log.duck_batches?.name ?? '—'}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: DUCK_DARK }}>{log.total_eggs}</td>
                    <td style={{ padding: '10px 14px', color: '#166534', fontWeight: 600 }}>{sellable}</td>
                    <td style={{ padding: '10px 14px', color: log.broken_eggs > 0 ? '#DC2626' : '#9ca39c' }}>
                      {log.broken_eggs > 0 ? log.broken_eggs : '—'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      {rate ? (
                        <span style={{ padding: '2px 8px', borderRadius: 12, background: Number(rate) >= 70 ? '#DCFCE7' : Number(rate) >= 50 ? '#FEF3C7' : '#FEE2E2', color: Number(rate) >= 70 ? '#166534' : Number(rate) >= 50 ? '#92400E' : '#991B1B', fontSize: 11, fontWeight: 700 }}>
                          {rate}%
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#9ca39c', fontStyle: 'italic', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.notes ?? '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Financials Tab
// ─────────────────────────────────────────────────────────────
function FinancialsTab({ transactions, trendData, revenue, expenses, net, lastRevenue, lastExpenses, lang, onAddClick, onAddEggSale, onDelete }: {
  transactions: Transaction[]
  trendData: TrendDataPoint[]
  revenue: number
  expenses: number
  net: number
  lastRevenue: number
  lastExpenses: number
  lang: Language
  onAddClick: () => void
  onAddEggSale: () => void
  onDelete: (tx: Transaction) => Promise<void>
}) {
  const l = translations[lang]
  const margin = revenue > 0 ? ((net / revenue) * 100).toFixed(1) : '0.0'

  return (
    <div>
      {/* Stat cards */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { label: l.revenue, value: formatBDTFull(revenue), sub: `${l.lastMonth}: ${formatBDTFull(lastRevenue)}`, accent: DUCK_COLOR },
          { label: l.expenses, value: formatBDTFull(expenses), sub: `${l.lastMonth}: ${formatBDTFull(lastExpenses)}`, accent: '#EF4444' },
        ].map(card => (
          <div key={card.label} style={{ flex: 1, minWidth: 200, background: '#fff', borderRadius: 16, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #e8ede8', borderLeft: `4px solid ${card.accent}` }}>
            <div style={{ fontSize: 12, color: '#6b7b6b', marginBottom: 6 }}>{card.label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#1a2e1a' }}>{card.value}</div>
            <div style={{ fontSize: 12, color: '#9ca39c', marginTop: 6 }}>{card.sub}</div>
          </div>
        ))}
        <div style={{ flex: 1, minWidth: 200, background: '#fff', borderRadius: 16, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #e8ede8', borderLeft: `4px solid ${net >= 0 ? '#22C55E' : '#EF4444'}` }}>
          <div style={{ fontSize: 12, color: '#6b7b6b', marginBottom: 6 }}>{l.netPL}</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: net >= 0 ? '#166534' : '#991B1B' }}>
            {net >= 0 ? '+' : '-'}{formatBDTFull(Math.abs(net))}
          </div>
          <div style={{ fontSize: 12, color: '#9ca39c', marginTop: 6 }}>{l.profitMargin}: {margin}%</div>
        </div>
      </div>

      {/* Trend chart */}
      {trendData.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #e8ede8', marginBottom: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>{l.revenueVsExpense}</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={trendData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ede8" vertical={false} />
              <XAxis dataKey={lang === 'en' ? 'month' : 'monthBn'} tick={{ fontSize: 12, fill: '#6b7b6b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#6b7b6b' }} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: number) => [formatBDTFull(v)]} contentStyle={{ borderRadius: 10, fontSize: 13, border: '1px solid #e8ede8' }} />
              <Bar dataKey="revenue" fill={DUCK_COLOR} radius={[6, 6, 0, 0]} name={l.revenue} />
              <Bar dataKey="expenses" fill="#EF4444" radius={[6, 6, 0, 0]} name={l.expenses} opacity={0.75} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Quick action buttons */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 4 }}>
        <button
          onClick={onAddEggSale}
          style={{ padding: '9px 18px', background: DUCK_LIGHT, border: `1px solid ${DUCK_COLOR}`, borderRadius: 10, color: DUCK_DARK, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
        >
          🥚 {lang === 'en' ? 'Record Egg Sale' : 'ডিম বিক্রি রেকর্ড'}
        </button>
        <button
          onClick={onAddClick}
          style={{ padding: '9px 18px', background: '#fff', border: '1px solid #e8ede8', borderRadius: 10, color: '#6b7b6b', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
        >
          + {lang === 'en' ? 'Other Transaction' : 'অন্য লেনদেন'}
        </button>
      </div>

      <TransactionTable
        transactions={transactions}
        lang={lang}
        title={l.transactions}
        showDivision={false}
        onAddClick={onAddClick}
        addButtonColor={DUCK_COLOR}
        onDelete={onDelete}
      />
    </div>
  )
}
