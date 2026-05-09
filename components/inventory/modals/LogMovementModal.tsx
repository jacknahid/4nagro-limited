'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Modal, Field, ErrorBox, Buttons, inputStyle } from './AddItemModal'
import type { Language } from '@/lib/translations'
import type { InventoryItem } from '@/types'

export default function LogMovementModal({ lang, item, defaultType, onClose, onSuccess }: {
  lang: Language
  item: InventoryItem
  defaultType: 'purchase' | 'usage' | 'adjustment' | 'loss'
  onClose: () => void
  onSuccess: () => void
}) {
  const supabase = createClient()
  const [form, setForm] = useState({
    movement_type: defaultType,
    quantity: '',
    unit_cost: '',
    movement_date: new Date().toISOString().split('T')[0],
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const isIn = form.movement_type === 'purchase' || form.movement_type === 'adjustment'
  const qty = parseFloat(form.quantity) || 0
  const cost = parseFloat(form.unit_cost) || 0
  const total = qty * cost

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (qty <= 0) { setError(lang === 'en' ? 'Quantity must be greater than 0.' : 'পরিমাণ ০ এর বেশি হতে হবে।'); return }
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }
    const { error: err } = await supabase.from('inventory_movements').insert({
      item_id: item.id,
      movement_type: form.movement_type,
      quantity: qty,
      unit_cost: cost > 0 ? cost : null,
      total_cost: total > 0 ? total : null,
      movement_date: form.movement_date,
      division_id: item.division_id,
      notes: form.notes.trim() || null,
      created_by: user.id,
    })
    setSaving(false)
    if (err) { setError(err.message); return }
    onSuccess(); onClose()
  }

  const types = [
    { value: 'purchase', en: '↑ Purchase', bn: '↑ ক্রয়', color: '#22C55E' },
    { value: 'usage', en: '↓ Usage', bn: '↓ ব্যবহার', color: '#EF4444' },
    { value: 'adjustment', en: '± Adjustment', bn: '± সমন্বয়', color: '#3B82F6' },
    { value: 'loss', en: '↓ Loss/Damage', bn: '↓ ক্ষতি', color: '#F59E0B' },
  ]

  return (
    <Modal title={`${lang === 'en' ? 'Log Movement' : 'মুভমেন্ট লগ'} — ${item.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Current stock display */}
          <div style={{ background: '#F8FAF5', borderRadius: 12, padding: '10px 14px', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#6b7b6b' }}>{lang === 'en' ? 'Current Stock' : 'বর্তমান স্টক'}</span>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#1a2e1a' }}>
              {(item.current_stock ?? 0).toFixed(2)} {item.unit}
            </span>
          </div>

          {/* Movement type */}
          <Field label={lang === 'en' ? 'Movement Type' : 'মুভমেন্টের ধরন'}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {types.map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => set('movement_type', t.value)}
                  style={{
                    padding: '9px', borderRadius: 10, border: `2px solid ${form.movement_type === t.value ? t.color : '#e8ede8'}`,
                    background: form.movement_type === t.value ? `${t.color}15` : '#fff',
                    color: form.movement_type === t.value ? t.color : '#6b7b6b', fontWeight: 600, fontSize: 13, cursor: 'pointer',
                  }}
                >
                  {lang === 'en' ? t.en : t.bn}
                </button>
              ))}
            </div>
          </Field>

          {/* Date */}
          <Field label={lang === 'en' ? 'Date' : 'তারিখ'}>
            <input type="date" value={form.movement_date} onChange={e => set('movement_date', e.target.value)} style={inputStyle} max={new Date().toISOString().split('T')[0]} />
          </Field>

          {/* Quantity + Unit cost */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label={`${lang === 'en' ? 'Quantity' : 'পরিমাণ'} (${item.unit}) *`}>
              <input type="number" value={form.quantity} onChange={e => set('quantity', e.target.value)} placeholder="0" min="0.01" step="0.01" style={inputStyle} required />
            </Field>
            {isIn && (
              <Field label={`${lang === 'en' ? 'Unit Cost (৳)' : 'একক মূল্য (৳)'}`}>
                <input type="number" value={form.unit_cost} onChange={e => set('unit_cost', e.target.value)} placeholder="0.00" min="0" step="0.01" style={inputStyle} />
              </Field>
            )}
          </div>

          {/* Total preview for purchases */}
          {isIn && total > 0 && (
            <div style={{ background: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: 10, padding: '10px 14px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, color: '#166534' }}>{lang === 'en' ? 'Total Cost' : 'মোট খরচ'}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: '#166534' }}>৳{total.toLocaleString('en', { minimumFractionDigits: 2 })}</span>
            </div>
          )}

          <Field label={lang === 'en' ? 'Notes (optional)' : 'নোট (ঐচ্ছিক)'}>
            <input type="text" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder={lang === 'en' ? 'Supplier, batch, reason...' : 'সরবরাহকারী, ব্যাচ, কারণ...'} style={inputStyle} />
          </Field>

          {error && <ErrorBox msg={error} />}
          <Buttons lang={lang} saving={saving} onClose={onClose} label={lang === 'en' ? `Save ${form.movement_type}` : 'সংরক্ষণ করুন'} />
        </div>
      </form>
    </Modal>
  )
}
