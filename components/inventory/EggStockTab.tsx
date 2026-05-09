'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Language } from '@/lib/translations'

interface EggSummary {
  produced: number
  broken: number
  sellable: number
  sold: number
  inStock: number
}

interface GradeSummary {
  grade: string
  sold: number
}

interface BatchSummary {
  batch_id: string
  batch_name: string
  produced: number
  sold: number
  inStock: number
}

export default function EggStockTab({ lang }: { lang: Language }) {
  const supabase = createClient()
  const [summary, setSummary] = useState<EggSummary>({ produced: 0, broken: 0, sellable: 0, sold: 0, inStock: 0 })
  const [gradeSummary, setGradeSummary] = useState<GradeSummary[]>([])
  const [batchSummary, setBatchSummary] = useState<BatchSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'thisMonth' | 'last30' | 'all'>('thisMonth')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const now = new Date()
      let fromDate = ''
      if (period === 'thisMonth') {
        fromDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      } else if (period === 'last30') {
        const d = new Date(); d.setDate(d.getDate() - 29)
        fromDate = d.toISOString().split('T')[0]
      }

      // Egg production
      let prodQ = supabase.from('egg_production').select('batch_id, total_eggs, broken_eggs, duck_batches(name)')
      if (fromDate) prodQ = prodQ.gte('production_date', fromDate)
      const { data: prodData } = await prodQ

      // Egg sales
      let salesQ = supabase.from('egg_sales').select('batch_id, quantity, egg_grade')
      if (fromDate) salesQ = salesQ.gte('sale_date', fromDate)
      const { data: salesData } = await salesQ

      const prod = prodData ?? []
      const sales = salesData ?? []

      const produced = prod.reduce((s, r) => s + Number(r.total_eggs), 0)
      const broken = prod.reduce((s, r) => s + Number(r.broken_eggs), 0)
      const sellable = produced - broken
      const sold = sales.reduce((s, r) => s + Number(r.quantity), 0)
      const inStock = Math.max(0, sellable - sold)

      setSummary({ produced, broken, sellable, sold, inStock })

      // Grade summary from sales
      const gradeMap: Record<string, number> = {}
      sales.forEach(s => {
        gradeMap[s.egg_grade] = (gradeMap[s.egg_grade] ?? 0) + Number(s.quantity)
      })
      setGradeSummary(Object.entries(gradeMap).map(([grade, sold]) => ({ grade, sold })))

      // Batch summary
      const batchMap: Record<string, BatchSummary> = {}
      prod.forEach(p => {
        const bid = p.batch_id
        const name = (p.duck_batches as any)?.name ?? bid
        if (!batchMap[bid]) batchMap[bid] = { batch_id: bid, batch_name: name, produced: 0, sold: 0, inStock: 0 }
        batchMap[bid].produced += Number(p.total_eggs) - Number(p.broken_eggs)
      })
      sales.forEach(s => {
        if (s.batch_id && batchMap[s.batch_id]) {
          batchMap[s.batch_id].sold += Number(s.quantity)
        }
      })
      Object.values(batchMap).forEach(b => { b.inStock = Math.max(0, b.produced - b.sold) })
      setBatchSummary(Object.values(batchMap))
    } finally {
      setLoading(false)
    }
  }, [period])

  useEffect(() => { load() }, [load])

  const gradeColors: Record<string, string> = { A: '#22C55E', B: '#F59E0B', C: '#EF4444', Mixed: '#8B5CF6' }

  return (
    <div>
      {/* Period filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {([
          { key: 'thisMonth', en: 'This Month', bn: 'এই মাস' },
          { key: 'last30', en: 'Last 30 Days', bn: 'গত ৩০ দিন' },
          { key: 'all', en: 'All Time', bn: 'সর্বকাল' },
        ] as const).map(p => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            style={{
              padding: '7px 16px', borderRadius: 20, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer',
              background: period === p.key ? '#F59E0B' : '#F3F4F6',
              color: period === p.key ? '#fff' : '#6b7b6b',
            }}
          >
            {lang === 'en' ? p.en : p.bn}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#9ca39c' }}>Loading...</div>
      ) : (
        <>
          {/* Main KPI cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 24 }}>
            {[
              { label: lang === 'en' ? 'Produced' : 'উৎপাদিত', value: summary.produced.toLocaleString(), color: '#F59E0B' },
              { label: lang === 'en' ? 'Broken' : 'ভাঙা', value: summary.broken.toLocaleString(), color: '#EF4444' },
              { label: lang === 'en' ? 'Sellable' : 'বিক্রযোগ্য', value: summary.sellable.toLocaleString(), color: '#22C55E' },
              { label: lang === 'en' ? 'Sold' : 'বিক্রিত', value: summary.sold.toLocaleString(), color: '#3B82F6' },
              { label: lang === 'en' ? 'In Stock' : 'স্টকে', value: summary.inStock.toLocaleString(), color: '#8B5CF6' },
            ].map(c => (
              <div key={c.label} style={{ background: '#fff', borderRadius: 14, padding: '14px 16px', border: '1px solid #e8ede8', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: '#9ca39c', marginBottom: 4, textTransform: 'uppercase' }}>{c.label}</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: c.color }}>{c.value}</div>
                <div style={{ fontSize: 11, color: '#9ca39c' }}>{lang === 'en' ? 'eggs' : 'ডিম'}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Grade breakdown */}
            <div style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e8ede8' }}>
              <h4 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1a2e1a' }}>
                {lang === 'en' ? 'Sales by Grade' : 'গ্রেড অনুযায়ী বিক্রয়'}
              </h4>
              {gradeSummary.length === 0 ? (
                <div style={{ color: '#9ca39c', fontSize: 13, textAlign: 'center', padding: 20 }}>
                  {lang === 'en' ? 'No sales data' : 'কোনো বিক্রয় তথ্য নেই'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {gradeSummary.map(g => (
                    <div key={g.grade} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{
                        padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700,
                        background: `${gradeColors[g.grade]}22`, color: gradeColors[g.grade] ?? '#6b7b6b', minWidth: 72, textAlign: 'center',
                      }}>
                        {lang === 'en' ? `Grade ${g.grade}` : `গ্রেড ${g.grade}`}
                      </span>
                      <div style={{ flex: 1, height: 6, background: '#f0f4f0', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', borderRadius: 3,
                          background: gradeColors[g.grade] ?? '#6b7b6b',
                          width: `${Math.min(100, (g.sold / Math.max(summary.sold, 1)) * 100)}%`,
                        }} />
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#374151', minWidth: 50, textAlign: 'right' }}>
                        {g.sold.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Batch breakdown */}
            <div style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e8ede8' }}>
              <h4 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1a2e1a' }}>
                {lang === 'en' ? 'Stock by Batch' : 'ব্যাচ অনুযায়ী স্টক'}
              </h4>
              {batchSummary.length === 0 ? (
                <div style={{ color: '#9ca39c', fontSize: 13, textAlign: 'center', padding: 20 }}>
                  {lang === 'en' ? 'No batch data. Log egg production to see stock.' : 'কোনো ব্যাচ তথ্য নেই।'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {batchSummary.map(b => (
                    <div key={b.batch_id} style={{ padding: '10px 12px', background: '#F8FAF5', borderRadius: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#1a2e1a' }}>{b.batch_name}</span>
                        <span style={{ fontSize: 14, fontWeight: 800, color: '#8B5CF6' }}>{b.inStock.toLocaleString()} {lang === 'en' ? 'in stock' : 'স্টকে'}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#9ca39c' }}>
                        {lang === 'en' ? 'Produced' : 'উৎপাদিত'}: {b.produced} · {lang === 'en' ? 'Sold' : 'বিক্রিত'}: {b.sold}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Info note */}
          <div style={{ marginTop: 16, padding: '12px 16px', background: '#FFFBEB', borderRadius: 10, border: '1px solid #F59E0B', fontSize: 12, color: '#92400E' }}>
            ℹ️ {lang === 'en'
              ? 'Stock = Sellable eggs produced − Eggs sold. Data is auto-calculated from Egg Log and Egg Sales.'
              : 'স্টক = উৎপাদিত বিক্রযোগ্য ডিম − বিক্রিত ডিম। ডিম লগ এবং ডিম বিক্রি থেকে স্বয়ংক্রিয়ভাবে গণনা হয়।'}
          </div>
        </>
      )}
    </div>
  )
}
