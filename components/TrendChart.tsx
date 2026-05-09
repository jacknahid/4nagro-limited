'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { formatBDTFull } from '@/lib/utils'
import { translations } from '@/lib/translations'
import type { Language } from '@/lib/translations'
import type { TrendDataPoint } from '@/types'

interface TrendChartProps {
  data: TrendDataPoint[]
  lang: Language
}

export default function TrendChart({ data, lang }: TrendChartProps) {
  const l = translations[lang]

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 16,
        padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        border: '1px solid #e8ede8',
        flex: '2 1 400px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>{l.revenueVsExpense}</h3>
        <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#6b7b6b' }}>
            <span style={{ width: 20, height: 3, background: '#22C55E', borderRadius: 2, display: 'inline-block' }} />
            {l.revenue}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#6b7b6b' }}>
            <span style={{ width: 20, height: 3, background: '#EF4444', borderRadius: 2, display: 'inline-block' }} />
            {l.expenses}
          </span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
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
            contentStyle={{
              borderRadius: 10,
              border: '1px solid #e8ede8',
              fontSize: 13,
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            }}
          />
          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#22C55E"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#22C55E', strokeWidth: 0 }}
            activeDot={{ r: 6, fill: '#22C55E' }}
            name={l.revenue}
          />
          <Line
            type="monotone"
            dataKey="expenses"
            stroke="#EF4444"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#EF4444', strokeWidth: 0 }}
            activeDot={{ r: 6, fill: '#EF4444' }}
            name={l.expenses}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
