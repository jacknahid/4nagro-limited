'use client'

import { useState } from 'react'
import { divisionsMeta } from '@/lib/utils'
import AddItemModal from './modals/AddItemModal'
import LogMovementModal from './modals/LogMovementModal'
import type { Language } from '@/lib/translations'
import type { InventoryData } from './InventoryModule'
import type { InventoryItem } from '@/types'

const DIVISION_NAMES: Record<string, { en: string; bn: string }> = {
  ducknest:  { en: 'DuckNest 🦆', bn: 'ডাকনেস্ট 🦆' },
  dairy:     { en: 'Dairy 🥛',    bn: 'ডেইরি 🥛' },
  fisheries: { en: 'Fisheries 🐟', bn: 'মৎস্য 🐟' },
  goat:      { en: 'Goat 🐐',     bn: 'ছাগল 🐐' },
  crops:     { en: 'Crops 🌾',    bn: 'ফসল 🌾' },
}

export default function FeedTab({ data, lang }: { data: InventoryData; lang: Language }) {
  const [filterDiv, setFilterDiv] = useState<string>('all')
  const [showAddItem, setShowAddItem] = useState(false)
  const [showLogMovement, setShowLogMovement] = useState<{ item: InventoryItem; type: 'purchase' | 'usage' } | null>(null)

  const feedItems = data.items.filter(i => i.category === 'feed')
  const filtered = filterDiv === 'all' ? feedItems : feedItems.filter(i => i.division_id === filterDiv || (filterDiv === 'shared' && !i.division_id))

  const totalPurchased = filtered.reduce((s, i) => s + (i.stock_in ?? 0), 0)
  const totalUsed = filtered.reduce((s, i) => s + (i.stock_out ?? 0), 0)
  const totalStock = filtered.reduce((s, i) => s + (i.current_stock ?? 0), 0)

  return (
    <div>
      {/* Controls */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <select
          value={filterDiv}
          onChange={e => setFilterDiv(e.target.value)}
          style={selectStyle}
        >
          <option value="all">{lang === 'en' ? 'All Divisions' : 'সব বিভাগ'}</option>
          <option value="shared">{lang === 'en' ? 'Shared / Company-wide' : 'শেয়ারড'}</option>
          {divisionsMeta.map(d => (
            <option key={d.id} value={d.id}>{DIVISION_NAMES[d.id]?.[lang] ?? d.id}</option>
          ))}
        </select>
        <div style={{ flex: 1 }} />
        <button onClick={() => setShowAddItem(true)} style={btnPrimary}>
          + {lang === 'en' ? 'Add Feed Item' : 'খাদ্য আইটেম যোগ'}
        </button>
      </div>

      {/* Summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: lang === 'en' ? 'Total Purchased' : 'মোট ক্রয়', value: totalPurchased.toFixed(1), color: '#22C55E' },
          { label: lang === 'en' ? 'Total Used' : 'মোট ব্যবহার', value: totalUsed.toFixed(1), color: '#EF4444' },
          { label: lang === 'en' ? 'In Stock' : 'স্টকে আছে', value: totalStock.toFixed(1), color: '#3B82F6' },
        ].map(c => (
          <div key={c.label} style={{ background: '#fff', borderRadius: 12, padding: '12px 16px', border: '1px solid #e8ede8', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#9ca39c', marginBottom: 4 }}>{c.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState icon="🌾" text={lang === 'en' ? 'No feed items yet. Add your first feed type.' : 'এখনও কোনো খাদ্য আইটেম নেই।'} />
      ) : (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e8ede8', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8FAF5', borderBottom: '1px solid #e8ede8' }}>
                {[
                  lang === 'en' ? 'Feed Item' : 'খাদ্য আইটেম',
                  lang === 'en' ? 'Division' : 'বিভাগ',
                  lang === 'en' ? 'Unit' : 'একক',
                  lang === 'en' ? 'Purchased' : 'ক্রয়',
                  lang === 'en' ? 'Used' : 'ব্যবহৃত',
                  lang === 'en' ? 'In Stock' : 'স্টকে',
                  lang === 'en' ? 'Actions' : 'কার্যক্রম',
                ].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, i) => {
                const stock = item.current_stock ?? 0
                const stockColor = stock <= 0 ? '#DC2626' : stock <= 5 ? '#F59E0B' : '#166534'
                return (
                  <tr key={item.id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid #f0f4f0' : 'none', background: i % 2 === 1 ? '#fafcfa' : '#fff' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1a2e1a' }}>{item.name}</td>
                    <td style={{ padding: '10px 14px', color: '#6b7b6b' }}>
                      {item.division_id ? (DIVISION_NAMES[item.division_id]?.[lang] ?? item.division_id) : (lang === 'en' ? '🌐 Shared' : '🌐 শেয়ারড')}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#6b7b6b' }}>{item.unit}</td>
                    <td style={{ padding: '10px 14px', color: '#166534', fontWeight: 600 }}>{(item.stock_in ?? 0).toFixed(1)}</td>
                    <td style={{ padding: '10px 14px', color: '#DC2626', fontWeight: 600 }}>{(item.stock_out ?? 0).toFixed(1)}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontWeight: 800, fontSize: 15, color: stockColor }}>{stock.toFixed(1)}</span>
                      <span style={{ fontSize: 11, color: '#9ca39c', marginLeft: 4 }}>{item.unit}</span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <ActionBtn label={lang === 'en' ? 'Buy' : 'ক্রয়'} color="#22C55E" onClick={() => setShowLogMovement({ item, type: 'purchase' })} />
                        <ActionBtn label={lang === 'en' ? 'Use' : 'ব্যবহার'} color="#EF4444" onClick={() => setShowLogMovement({ item, type: 'usage' })} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showAddItem && (
        <AddItemModal lang={lang} defaultCategory="feed" onClose={() => setShowAddItem(false)} onSuccess={data.reload} />
      )}
      {showLogMovement && (
        <LogMovementModal
          lang={lang}
          item={showLogMovement.item}
          defaultType={showLogMovement.type}
          onClose={() => setShowLogMovement(null)}
          onSuccess={data.reload}
        />
      )}
    </div>
  )
}

function ActionBtn({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{ padding: '4px 10px', border: `1px solid ${color}`, borderRadius: 6, background: 'transparent', color, fontWeight: 600, fontSize: 11, cursor: 'pointer' }}
    >
      {label}
    </button>
  )
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca39c' }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 14 }}>{text}</div>
    </div>
  )
}

const thStyle: React.CSSProperties = { padding: '10px 14px', textAlign: 'left', fontSize: 11, color: '#6b7b6b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }
const selectStyle: React.CSSProperties = { padding: '8px 14px', border: '1px solid #e8ede8', borderRadius: 10, fontSize: 13, background: '#fff', color: '#374151', minWidth: 180 }
const btnPrimary: React.CSSProperties = { padding: '9px 18px', background: '#22C55E', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }
