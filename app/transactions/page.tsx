'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Filter, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { translations } from '@/lib/translations'
import { divisionsMeta, divisionNames, formatBDTFull, getDivisionMeta } from '@/lib/utils'
import AppShell from '@/components/AppShell'
import AddTransactionModal from '@/components/AddTransactionModal'
import type { Language } from '@/lib/translations'
import type { Transaction, TransactionFilters } from '@/types'

const defaultFilters: TransactionFilters = {
  divisionId: 'all',
  type: 'all',
  search: '',
  dateFrom: '',
  dateTo: '',
}

export default function TransactionsPage() {
  const [lang, setLang] = useState<Language>('en')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<TransactionFilters>(defaultFilters)
  const [showModal, setShowModal] = useState(false)
  const [totalIncome, setTotalIncome] = useState(0)
  const [totalExpense, setTotalExpense] = useState(0)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push('/login')
    })
    const saved = localStorage.getItem('4n-lang') as Language | null
    if (saved === 'bn' || saved === 'en') setLang(saved)
    const handler = (e: Event) => setLang((e as CustomEvent<Language>).detail)
    window.addEventListener('langChange', handler)
    return () => window.removeEventListener('langChange', handler)
  }, [])

  const loadTransactions = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('transactions')
      .select('*, divisions(*)')
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (filters.divisionId !== 'all') query = query.eq('division_id', filters.divisionId)
    if (filters.type !== 'all') query = query.eq('type', filters.type)
    if (filters.dateFrom) query = query.gte('transaction_date', filters.dateFrom)
    if (filters.dateTo) query = query.lte('transaction_date', filters.dateTo)

    const { data } = await query
    const allTx = (data ?? []) as Transaction[]

    // Client-side search filter
    const filtered = filters.search
      ? allTx.filter(
          (tx) =>
            tx.category_name?.toLowerCase().includes(filters.search.toLowerCase()) ||
            tx.notes?.toLowerCase().includes(filters.search.toLowerCase())
        )
      : allTx

    setTransactions(filtered)
    setTotalIncome(filtered.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0))
    setTotalExpense(filtered.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0))
    setLoading(false)
  }, [filters])

  useEffect(() => {
    loadTransactions()
  }, [loadTransactions])

  const handleDelete = async (tx: Transaction) => {
    setDeletingId(tx.id)
    if (tx.category_name === 'Egg Sales') {
      await supabase.from('egg_sales').delete().eq('transaction_id', tx.id)
    }
    await supabase.from('transactions').delete().eq('id', tx.id)
    setDeletingId(null)
    setConfirmDeleteId(null)
    await loadTransactions()
  }

  const l = translations[lang]
  const hasActiveFilters =
    filters.divisionId !== 'all' ||
    filters.type !== 'all' ||
    filters.search !== '' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== ''

  return (
    <AppShell>
      {/* Header */}
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a2e1a', letterSpacing: '-0.02em' }}>
            {l.allTransactions}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#9ca39c' }}>
            {transactions.length} {lang === 'en' ? 'records' : 'রেকর্ড'}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          style={{
            background: 'linear-gradient(135deg, #22C55E, #16a34a)',
            color: '#fff',
            border: 'none',
            borderRadius: 10,
            padding: '10px 20px',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontFamily: 'inherit',
            boxShadow: '0 4px 12px rgba(34,197,94,0.3)',
          }}
        >
          + {l.addTransaction}
        </button>
      </div>

      {/* Summary badges */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <SummaryBadge
          label={l.revenue}
          value={formatBDTFull(totalIncome)}
          color="#166534"
          bg="#DCFCE7"
        />
        <SummaryBadge
          label={l.expenses}
          value={formatBDTFull(totalExpense)}
          color="#991B1B"
          bg="#FEE2E2"
        />
        <SummaryBadge
          label={l.netPL}
          value={(totalIncome - totalExpense >= 0 ? '+' : '-') + formatBDTFull(Math.abs(totalIncome - totalExpense))}
          color={totalIncome - totalExpense >= 0 ? '#166534' : '#991B1B'}
          bg={totalIncome - totalExpense >= 0 ? '#DCFCE7' : '#FEE2E2'}
        />
      </div>

      {/* Filters */}
      <div
        style={{
          background: '#fff',
          borderRadius: 14,
          padding: '18px 20px',
          marginBottom: 20,
          border: '1px solid #e8ede8',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          alignItems: 'flex-end',
        }}
      >
        {/* Search */}
        <div style={{ flex: '2 1 200px', position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca39c' }} />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder={l.search}
            style={{ ...filterInputStyle, paddingLeft: 34 }}
          />
        </div>

        {/* Division */}
        <div style={{ flex: '1 1 150px' }}>
          <label style={filterLabelStyle}>{l.division}</label>
          <select
            value={filters.divisionId}
            onChange={(e) => setFilters({ ...filters, divisionId: e.target.value })}
            style={filterInputStyle}
          >
            <option value="all">{l.allDivisions}</option>
            {divisionsMeta.map((d) => (
              <option key={d.id} value={d.id}>
                {d.icon} {divisionNames[lang][d.id as keyof typeof divisionNames.en]}
              </option>
            ))}
          </select>
        </div>

        {/* Type */}
        <div style={{ flex: '1 1 130px' }}>
          <label style={filterLabelStyle}>{l.type}</label>
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as TransactionFilters['type'] })}
            style={filterInputStyle}
          >
            <option value="all">{lang === 'en' ? 'All types' : 'সব ধরন'}</option>
            <option value="income">{l.income}</option>
            <option value="expense">{l.expense}</option>
          </select>
        </div>

        {/* Date from */}
        <div style={{ flex: '1 1 140px' }}>
          <label style={filterLabelStyle}>{l.from}</label>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
            style={filterInputStyle}
          />
        </div>

        {/* Date to */}
        <div style={{ flex: '1 1 140px' }}>
          <label style={filterLabelStyle}>{l.to}</label>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
            style={filterInputStyle}
          />
        </div>

        {/* Clear */}
        {hasActiveFilters && (
          <button
            onClick={() => setFilters(defaultFilters)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '9px 14px',
              borderRadius: 9,
              border: '1.5px solid #d1d9d1',
              background: '#fff',
              color: '#6b7b6b',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
            }}
          >
            <X size={13} /> {l.clearFilters}
          </button>
        )}
      </div>

      {/* Table */}
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          padding: 24,
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          border: '1px solid #e8ede8',
        }}
      >
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#9ca39c', fontSize: 14 }}>{l.loading}</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 2px' }}>
              <thead>
                <tr>
                  {[l.date, l.division, l.category, l.type, l.amount, l.notes, ''].map((h, i) => (
                    <th
                      key={i}
                      style={{
                        padding: '8px 12px',
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#6b7b6b',
                        textAlign: h === '' ? 'right' : 'left',
                        borderBottom: '1.5px solid #e8ede8',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px 12px', textAlign: 'center', color: '#9ca39c', fontSize: 14 }}>
                      {hasActiveFilters ? l.noResults : l.noTransactions}
                    </td>
                  </tr>
                )}
                {transactions.map((tx) => {
                  const divMeta = getDivisionMeta(tx.division_id)
                  const divName = divMeta
                    ? divisionNames[lang][tx.division_id as keyof typeof divisionNames.en]
                    : tx.division_id
                  return (
                    <tr
                      key={tx.id}
                      style={{ transition: 'background 0.1s' }}
                      onMouseOver={(e) => (e.currentTarget.style.background = '#f8faf5')}
                      onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '10px 12px', fontSize: 13, color: '#4a5a4a', whiteSpace: 'nowrap' }}>
                        {tx.transaction_date}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500,
                          background: divMeta?.bgLight ?? '#F3F4F6', color: divMeta?.color ?? '#374151',
                          whiteSpace: 'nowrap',
                        }}>
                          {divMeta?.icon} {divName}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: 13, color: '#4a5a4a' }}>
                        {tx.category_name || '—'}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          display: 'inline-block', padding: '3px 10px', borderRadius: 20,
                          fontSize: 12, fontWeight: 600,
                          background: tx.type === 'income' ? '#DCFCE7' : '#FEE2E2',
                          color: tx.type === 'income' ? '#166534' : '#991B1B',
                        }}>
                          {tx.type === 'income' ? l.income : l.expense}
                        </span>
                      </td>
                      <td style={{
                        padding: '10px 12px', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap',
                        color: tx.type === 'income' ? '#166534' : '#991B1B',
                      }}>
                        {tx.type === 'income' ? '+' : '-'}{formatBDTFull(tx.amount)}
                      </td>
                      <td style={{
                        padding: '10px 12px', fontSize: 13, color: '#6b7b6b',
                        maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>
                        {tx.notes || '—'}
                      </td>
                      {/* Delete */}
                      <td style={{ padding: '6px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {confirmDeleteId === tx.id ? (
                          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                            <span style={{ fontSize: 12, color: '#EF4444', fontWeight: 600 }}>
                              {lang === 'en' ? 'Delete?' : 'মুছবেন?'}
                            </span>
                            <button
                              onClick={() => handleDelete(tx)}
                              disabled={deletingId === tx.id}
                              style={{ background: '#EF4444', color: '#fff', border: 'none', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontWeight: 600, fontSize: 11, fontFamily: 'inherit' }}
                            >
                              {deletingId === tx.id ? '...' : (lang === 'en' ? 'Yes' : 'হ্যাঁ')}
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              style={{ background: '#e8ede8', color: '#4a5a4a', border: 'none', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontWeight: 600, fontSize: 11, fontFamily: 'inherit' }}
                            >
                              {lang === 'en' ? 'No' : 'না'}
                            </button>
                          </span>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(tx.id)}
                            title={lang === 'en' ? 'Delete' : 'মুছুন'}
                            style={{ background: 'transparent', border: '1px solid #e8ede8', borderRadius: 7, padding: '4px 8px', cursor: 'pointer', color: '#9ca39c', fontSize: 13, lineHeight: 1, transition: 'all 0.15s', fontFamily: 'inherit' }}
                            onMouseOver={(e) => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FECACA'; e.currentTarget.style.color = '#EF4444' }}
                            onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#e8ede8'; e.currentTarget.style.color = '#9ca39c' }}
                          >
                            🗑
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <AddTransactionModal
          lang={lang}
          onClose={() => setShowModal(false)}
          onSuccess={loadTransactions}
        />
      )}
    </AppShell>
  )
}

function SummaryBadge({ label, value, color, bg }: { label: string; value: string; color: string; bg: string }) {
  return (
    <div style={{
      background: bg, borderRadius: 10, padding: '10px 18px',
      display: 'flex', alignItems: 'center', gap: 10,
    }}>
      <span style={{ fontSize: 12, color: color, fontWeight: 500, opacity: 0.7 }}>{label}</span>
      <span style={{ fontSize: 15, fontWeight: 700, color }}>{value}</span>
    </div>
  )
}

const filterInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 9,
  border: '1.5px solid #d1d9d1',
  fontSize: 13,
  outline: 'none',
  background: '#fafcfa',
  color: '#1a2e1a',
  fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
  boxSizing: 'border-box',
}

const filterLabelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: '#6b7b6b',
  display: 'block',
  marginBottom: 5,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
}
