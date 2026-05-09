'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { formatBDTFull } from '@/lib/utils'
import { translations } from '@/lib/translations'
import type { Language } from '@/lib/translations'
import type { CostBreakdownItem } from '@/types'

interface CostBreakdownChartProps {
  data: CostBreakdownItem[]
  lang: Language
}

export default function CostBreakdownChart({ data, lang }: CostBreakdownChartProps) {
  const l = translations[lang]
  const total = data.reduce((sum, item) => sum + item.value, 0)

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 16,
        padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        border: '1px solid #e8ede8',
        flex: '1 1 280px',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>
        {l.costBreakdown}
      </h3>

      {data.length === 0 ? (
        <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca39c', fontSize: 14 }}>
          {l.noTransactions}
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={75}
                paddingAngle={3}
                dataKey="value"
              >
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: number) => [formatBDTFull(v)]}
                contentStyle={{ borderRadius: 10, fontSize: 13, border: '1px solid #e8ede8' }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 8 }}>
            {data.map((item) => {
              const pct = total > 0 ? ((item.value / total) * 100).toFixed(0) : '0'
              return (
                <span
                  key={item.name}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#6b7b6b' }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: item.color,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  {lang === 'en' ? item.name : item.nameBn}
                  <span style={{ color: '#9ca39c' }}>({pct}%)</span>
                </span>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
