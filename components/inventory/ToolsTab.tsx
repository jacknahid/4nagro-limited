'use client'

import { useState } from 'react'
import { formatBDTFull } from '@/lib/utils'
import AddItemModal from './modals/AddItemModal'
import LogMovementModal from './modals/LogMovementModal'
import type { Language } from '@/lib/translations'
import type { InventoryData } from './InventoryModule'
import type { InventoryItem } from '@/types'

const CATEGORY_ICONS: Record<string, string> = {
  tool: '🔧', accessory: '🪣', other: '📦',
}

const DIVISION_NAMES: Record<string, { en: string; bn: string }> = {
  ducknest:  { en: 'DuckNest', bn: 'ডাকনেস্ট' },
  dairy:     { en: 'Dairy',    bn: 'ডেইরি' },
  fisheries: { en: 'Fisheries', bn: 'মৎস্য' },
  goat:      { en: 'Goat',     bn: 'ছাগল' },
  crops:     { en: 'Crops',    bn: 'ফসল' },
}

export default function ToolsTab({ data, lang }: { data: InventoryData; lang: Language }) {
  const [showAdd, setShowAdd] = useState(false)
  const [showLog, setShowLog] = useState<InventoryItem | null>(null)
  const [filterCat, setFilterCat] = useState<'all' | 'tool' | 'accessory' | 'other'>('all')

  const toolItems = data.items.filter(i => ['tool', 'accessory', 'other'].includes(i.category))
  const filtered = filterCat === 'all' ? toolItems : toolItems.filter(i => i.category === filterCat)

  const totalQty = filtered.reduce((s, i) => s + (i.current_stock ?? 0), 0)
  const totalValue = filtered.reduce((s, i) => {
    const purchases = data.movements.filter(m => m.item_id === i.id && m.movement_type === 'purchase')
    const cost = purchases.reduce((ss, m) => ss + Number(m.total_cost ?? 0), 0)
    return s + cost
  }, 0)

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['all', 'tool', 'accessory', 'other'] as const).map(c => (
            <button
              key={c}
              onClick={() => setFilterCat(c)}
              style={{
                padding: '6px 14px', borderRadius: 20, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: filterCat === c ? '#3B82F6' : '#F3F4F6',
                color: filterCat === c ? '#fff' : '#6b7b6b',
              }}
            >
              {c === 'all' ? (lang === 'en' ? 'All' : 'সব') :
               c === 'tool' ? (lang === 'en' ? '🔧 Tools' : '🔧 সরঞ্জাম') :
               c === 'accessory' ? (lang === 'en' ? '🪣 Accessories' : '🪣 আনুষাঙ্গিক') :
               (lang === 'en' ? '📦 Other' : '📦 অন্যান্য')}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={() => setShowAdd(true)} style={{ padding: '9px 18px', background: '#3B82F6', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
          + {lang === 'en' ? 'Add Item' : 'আইটেম যোগ'}
        </button>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: lang === 'en' ? 'Total Items' : 'মোট আইটেম', value: `${filtered.length}`, color: '#3B82F6' },
          { label: lang === 'en' ? 'Total Qty' : 'মোট পরিমাণ', value: `${totalQty.toFixed(0)}`, color: '#22C55E' },
          { label: lang === 'en' ? 'Total Cost' : 'মোট খরচ', value: formatBDTFull(totalValue), color: '#F59E0B' },
        ].map(c => (
          <div key={c.label} style={{ background: '#fff', borderRadius: 12, padding: '12px 16px', border: '1px solid #e8ede8', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#9ca39c', marginBottom: 4 }}>{c.label}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca39c' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔧</div>
          <div style={{ fontSize: 14 }}>{lang === 'en' ? 'No tools added yet.' : 'এখনও কোনো সরঞ্জাম যোগ হয়নি।'}</div>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e8ede8', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8FAF5', borderBottom: '1px solid #e8ede8' }}>
                {[
                  lang === 'en' ? 'Item' : 'আইটেম',
                  lang === 'en' ? 'Category' : 'বিভাগ',
                  lang === 'en' ? 'Division' : 'ডিভিশন',
                  lang === 'en' ? 'Qty' : 'পরিমাণ',
                  lang === 'en' ? 'Unit' : 'একক',
                  lang === 'en' ? 'Total Cost' : 'মোট খরচ',
                  lang === 'en' ? 'Actions' : 'কার্যক্রম',
                ].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, color: '#6b7b6b', fontWeight: 600, textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, i) => {
                const purchases = data.movements.filter(m => m.item_id === item.id && m.movement_type === 'purchase')
                const cost = purchases.reduce((s, m) => s + Number(m.total_cost ?? 0), 0)
                const qty = item.current_stock ?? 0
                return (
                  <tr key={item.id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid #f0f4f0' : 'none', background: i % 2 === 1 ? '#fafcfa' : '#fff' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1a2e1a' }}>
                      <span style={{ marginRight: 6 }}>{CATEGORY_ICONS[item.category] ?? '📦'}</span>
                      {item.name}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#6b7b6b', textTransform: 'capitalize' }}>{item.category}</td>
                    <td style={{ padding: '10px 14px', color: '#6b7b6b' }}>
                      {item.division_id ? (DIVISION_NAMES[item.division_id]?.[lang] ?? item.division_id) : (lang === 'en' ? 'Shared' : 'শেয়ারড')}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 800, fontSize: 16, color: qty <= 0 ? '#DC2626' : '#1a2e1a' }}>{qty.toFixed(0)}</td>
                    <td style={{ padding: '10px 14px', color: '#9ca39c' }}>{item.unit}</td>
                    <td style={{ padding: '10px 14px', color: '#6b7b6b' }}>{cost > 0 ? formatBDTFull(cost) : '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <button
                        onClick={() => setShowLog(item)}
                        style={{ padding: '4px 10px', border: '1px solid #EF4444', borderRadius: 6, background: 'transparent', color: '#EF4444', fontWeight: 600, fontSize: 11, cursor: 'pointer' }}
                      >
                        {lang === 'en' ? '↓ Log Loss' : '↓ ক্ষতি লগ'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && <AddItemModal lang={lang} defaultCategory="tool" onClose={() => setShowAdd(false)} onSuccess={data.reload} />}
      {showLog && <LogMovementModal lang={lang} item={showLog} defaultType="loss" onClose={() => setShowLog(null)} onSuccess={data.reload} />}
    </div>
  )
}
