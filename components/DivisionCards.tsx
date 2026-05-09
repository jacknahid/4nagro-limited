'use client'

import { useRouter } from 'next/navigation'
import { formatBDT } from '@/lib/utils'
import { divisionsMeta, divisionNames } from '@/lib/utils'
import { translations } from '@/lib/translations'
import type { Language } from '@/lib/translations'
import type { DivisionFinancials } from '@/types'

interface DivisionCardsProps {
  financials: DivisionFinancials[]
  lang: Language
}

export default function DivisionCards({ financials, lang }: DivisionCardsProps) {
  const router = useRouter()
  const l = translations[lang]

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 16,
        padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        border: '1px solid #e8ede8',
        marginBottom: 24,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>
          {l.divisionPerformance}
        </h3>
        <span style={{ fontSize: 12, color: '#9ca39c' }}>{l.thisMonth}</span>
      </div>

      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        {divisionsMeta.map((divMeta) => {
          const fin = financials.find((f) => f.divisionId === divMeta.id)
          const rev = fin?.revenue ?? 0
          const exp = fin?.expenses ?? 0
          const net = rev - exp
          const margin = rev > 0 ? ((net / rev) * 100).toFixed(1) : '0.0'
          const name = divisionNames[lang][divMeta.id as keyof typeof divisionNames.en]

          return (
            <DivisionCard
              key={divMeta.id}
              id={divMeta.id}
              icon={divMeta.icon}
              color={divMeta.color}
              bgLight={divMeta.bgLight}
              name={name}
              revenue={rev}
              expenses={exp}
              net={net}
              margin={margin}
              revLabel={l.revenue}
              expLabel={l.expenses}
              onClick={() => router.push(`/division/${divMeta.id}`)}
            />
          )
        })}
      </div>
    </div>
  )
}

function DivisionCard({
  id,
  icon,
  color,
  bgLight,
  name,
  revenue,
  expenses,
  net,
  margin,
  revLabel,
  expLabel,
  onClick,
}: {
  id: string
  icon: string
  color: string
  bgLight: string
  name: string
  revenue: number
  expenses: number
  net: number
  margin: string
  revLabel: string
  expLabel: string
  onClick: () => void
}) {
  return (
    <div
      onClick={onClick}
      style={{
        background: bgLight,
        borderRadius: 16,
        padding: 20,
        cursor: 'pointer',
        transition: 'all 0.2s',
        border: '2px solid transparent',
        flex: '1 1 170px',
        minWidth: 170,
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.borderColor = color
        e.currentTarget.style.boxShadow = `0 4px 16px ${color}22`
        e.currentTarget.style.transform = 'translateY(-2px)'
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.borderColor = 'transparent'
        e.currentTarget.style.boxShadow = 'none'
        e.currentTarget.style.transform = 'translateY(0)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 22 }}>{icon}</span>
        <span style={{ fontWeight: 700, fontSize: 14, color: '#1a2e1a' }}>{name}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: '#6b7b6b' }}>{revLabel}</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#166534' }}>{formatBDT(revenue)}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ fontSize: 12, color: '#6b7b6b' }}>{expLabel}</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#991B1B' }}>{formatBDT(expenses)}</span>
      </div>

      <div
        style={{
          borderTop: '1px solid rgba(0,0,0,0.07)',
          paddingTop: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '3px 10px',
            borderRadius: 20,
            fontSize: 12,
            fontWeight: 600,
            background: net >= 0 ? '#DCFCE7' : '#FEE2E2',
            color: net >= 0 ? '#166534' : '#991B1B',
          }}
        >
          {net >= 0 ? '+' : ''}
          {formatBDT(net)}
        </span>
        <span style={{ fontSize: 11, color: '#9ca39c' }}>{margin}%</span>
      </div>
    </div>
  )
}
