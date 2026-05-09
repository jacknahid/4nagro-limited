'use client'

import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { formatBDTFull, pctChange } from '@/lib/utils'
import { translations } from '@/lib/translations'
import type { Language } from '@/lib/translations'

interface StatCardsProps {
  revenue: number
  expenses: number
  net: number
  lastRevenue: number
  lastExpenses: number
  lastNet: number
  lang: Language
}

export default function StatCards({
  revenue,
  expenses,
  net,
  lastRevenue,
  lastExpenses,
  lang,
}: StatCardsProps) {
  const l = translations[lang]
  const revChange = pctChange(revenue, lastRevenue)
  const expChange = pctChange(expenses, lastExpenses)
  const margin = revenue > 0 ? ((net / revenue) * 100).toFixed(1) : '0.0'

  return (
    <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
      {/* Revenue card */}
      <StatCard
        accent="#22C55E"
        label={l.totalRevenue}
        value={formatBDTFull(revenue)}
        change={revChange}
        positive={revChange >= 0}
        sublabel={`${lang === 'en' ? 'vs last month' : 'গত মাসের তুলনায়'}`}
      />
      {/* Expenses card */}
      <StatCard
        accent="#EF4444"
        label={l.totalExpenses}
        value={formatBDTFull(expenses)}
        change={expChange}
        positive={expChange <= 0}  // lower expenses = good
        sublabel={`${lang === 'en' ? 'vs last month' : 'গত মাসের তুলনায়'}`}
        invertArrow
      />
      {/* Net P/L card */}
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
        <div style={{ fontSize: 12, color: '#6b7b6b', fontWeight: 500, marginBottom: 8 }}>{l.netPL}</div>
        <div
          style={{
            fontSize: 26,
            fontWeight: 700,
            color: net >= 0 ? '#166534' : '#991B1B',
          }}
        >
          {net >= 0 ? '+' : ''}
          {net < 0 ? '-' : ''}
          {formatBDTFull(Math.abs(net))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <span
            style={{
              display: 'inline-block',
              padding: '3px 10px',
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 600,
              background: net >= 0 ? '#DCFCE7' : '#FEE2E2',
              color: net >= 0 ? '#166534' : '#991B1B',
            }}
          >
            {net >= 0 ? l.profit : l.loss}
          </span>
          <span style={{ color: '#9ca39c', fontSize: 12 }}>
            {l.profitMargin}: {margin}%
          </span>
        </div>
      </div>
    </div>
  )
}

function StatCard({
  accent,
  label,
  value,
  change,
  positive,
  sublabel,
  invertArrow = false,
}: {
  accent: string
  label: string
  value: string
  change: number
  positive: boolean
  sublabel: string
  invertArrow?: boolean
}) {
  const showUp = invertArrow ? !positive : positive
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
      <div style={{ fontSize: 12, color: '#6b7b6b', fontWeight: 500, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: '#1a2e1a' }}>{value}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10, fontSize: 13 }}>
        {showUp ? (
          <ArrowUpRight size={14} color={positive ? '#22C55E' : '#EF4444'} />
        ) : (
          <ArrowDownRight size={14} color={positive ? '#22C55E' : '#EF4444'} />
        )}
        <span style={{ color: positive ? '#22C55E' : '#EF4444', fontWeight: 600 }}>
          {Math.abs(change)}%
        </span>
        <span style={{ color: '#9ca39c' }}>{sublabel}</span>
      </div>
    </div>
  )
}
