'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Language } from '@/lib/translations'
import type { DuckBatch } from '@/types'

interface AddEggSaleModalProps {
  lang: Language
  batches: DuckBatch[]
  onClose: () => void
  onSuccess: () => void
}

const DUCK_COLOR = '#F59E0B'
const DUCK_DARK = '#92400E'
const DUCK_LIGHT = '#FFFBEB'

const CUSTOMER_TYPES = {
  en: [
    { value: 'retail',     label: 'Retail',           icon: '🛒' },
    { value: 'wholesale',  label: 'Wholesale',         icon: '📦' },
    { value: 'regular',    label: 'Regular',           icon: '⭐' },
  ],
  bn: [
    { value: 'retail',     label: 'খুচরা',             icon: '🛒' },
    { value: 'wholesale',  label: 'পাইকারি',           icon: '📦' },
    { value: 'regular',    label: 'নিয়মিত গ্রাহক',    icon: '⭐' },
  ],
}

const EGG_GRADES = {
  en: [
    { value: 'A',     label: 'Grade A',  desc: 'Large, clean' },
    { value: 'B',     label: 'Grade B',  desc: 'Medium, minor marks' },
    { value: 'C',     label: 'Grade C',  desc: 'Small / cracked' },
    { value: 'Mixed', label: 'Mixed',    desc: 'Assorted' },
  ],
  bn: [
    { value: 'A',     label: 'গ্রেড A',  desc: 'বড়, পরিষ্কার' },
    { value: 'B',     label: 'গ্রেড B',  desc: 'মাঝারি, সামান্য দাগ' },
    { value: 'C',     label: 'গ্রেড C',  desc: 'ছোট / ফাটা' },
    { value: 'Mixed', label: 'মিশ্র',    desc: 'বিভিন্ন গ্রেড' },
  ],
}

export default function AddEggSaleModal({ lang, batches, onClose, onSuccess }: AddEggSaleModalProps) {
  const supabase = createClient()

  const [form, setForm] = useState({
    batch_id:       batches[0]?.id ?? '',
    sale_date:      new Date().toISOString().split('T')[0],
    customer_name:  '',
    customer_type:  'retail',
    customer_phone: '',
    egg_grade:      'A',
    quantity:       '',
    rate_per_egg:   '',
    notes:          '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const qty   = parseInt(form.quantity)     || 0
  const rate  = parseFloat(form.rate_per_egg) || 0
  const total = qty * rate

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.customer_name.trim()) {
      setError(lang === 'en' ? 'Customer name is required.' : 'গ্রাহকের নাম প্রয়োজন।')
      return
    }
    if (qty <= 0) {
      setError(lang === 'en' ? 'Quantity must be greater than 0.' : 'পরিমাণ ০ এর বেশি হতে হবে।')
      return
    }
    if (rate <= 0) {
      setError(lang === 'en' ? 'Rate per egg must be greater than 0.' : 'প্রতি ডিমের দর ০ এর বেশি হতে হবে।')
      return
    }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }

    // Build rich notes string for transaction record
    const gradePart = form.egg_grade === 'Mixed' ? 'Mixed grade' : `Grade ${form.egg_grade}`
    const txNotes = [
      `${qty} eggs @ ৳${rate}/egg (${gradePart})`,
      `Customer: ${form.customer_name.trim()} · ${form.customer_type}`,
      form.customer_phone ? `📞 ${form.customer_phone}` : null,
      form.notes.trim() || null,
    ].filter(Boolean).join(' | ')

    // Step 1 — create income transaction
    const { data: txData, error: txErr } = await supabase
      .from('transactions')
      .insert({
        division_id:      'ducknest',
        category_name:    'Egg Sales',
        type:             'income',
        amount:           total,
        transaction_date: form.sale_date,
        notes:            txNotes,
        created_by:       user.id,
      })
      .select('id')
      .single()

    if (txErr) { setError(txErr.message); setSaving(false); return }

    // Step 2 — store detailed egg sale record
    const { error: saleErr } = await supabase.from('egg_sales').insert({
      batch_id:       form.batch_id || null,
      sale_date:      form.sale_date,
      customer_name:  form.customer_name.trim(),
      customer_type:  form.customer_type,
      customer_phone: form.customer_phone.trim() || null,
      egg_grade:      form.egg_grade,
      quantity:       qty,
      rate_per_egg:   rate,
      total_amount:   total,
      notes:          form.notes.trim() || null,
      transaction_id: txData?.id ?? null,
      created_by:     user.id,
    })

    setSaving(false)
    if (saleErr) { setError(saleErr.message); return }
    onSuccess()
    onClose()
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 540, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', maxHeight: '94vh', overflowY: 'auto' }}>

        {/* ── Header ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#1a2e1a' }}>
              🥚 {lang === 'en' ? 'Record Egg Sale' : 'ডিম বিক্রি রেকর্ড'}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#9ca39c' }}>
              {lang === 'en'
                ? 'Logs sale details and auto-creates an income entry'
                : 'বিক্রির তথ্য সংরক্ষণ করে এবং আয় এন্ট্রি তৈরি করে'}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ width: 34, height: 34, borderRadius: '50%', border: 'none', background: '#e8ede8', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

            {/* ── SALE DETAILS ── */}
            <Divider>{lang === 'en' ? 'Sale Details' : 'বিক্রির তথ্য'}</Divider>

            {/* Batch + Date */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'From Batch' : 'কোন ব্যাচ'}</label>
                <select value={form.batch_id} onChange={e => set('batch_id', e.target.value)} style={inputStyle}>
                  <option value="">{lang === 'en' ? '— All / Any —' : '— যেকোনো ব্যাচ —'}</option>
                  {batches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'Sale Date' : 'বিক্রির তারিখ'}</label>
                <input
                  type="date"
                  value={form.sale_date}
                  onChange={e => set('sale_date', e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Egg Grade */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Egg Grade' : 'ডিমের গ্রেড'}</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {EGG_GRADES[lang].map(g => {
                  const active = form.egg_grade === g.value
                  return (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => set('egg_grade', g.value)}
                      style={{
                        padding: '10px 6px',
                        borderRadius: 12,
                        border: `2px solid ${active ? DUCK_COLOR : '#e8ede8'}`,
                        background: active ? DUCK_LIGHT : '#fff',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.12s',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, color: active ? DUCK_DARK : '#374151' }}>{g.label}</div>
                      <div style={{ fontSize: 10, color: '#9ca39c', marginTop: 2 }}>{g.desc}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Quantity + Rate */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'Quantity (eggs) *' : 'পরিমাণ (ডিম) *'}</label>
                <input
                  type="number"
                  value={form.quantity}
                  onChange={e => set('quantity', e.target.value)}
                  placeholder="e.g. 300"
                  min="1"
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'Rate / Egg (৳) *' : 'প্রতি ডিমের দর (৳) *'}</label>
                <input
                  type="number"
                  value={form.rate_per_egg}
                  onChange={e => set('rate_per_egg', e.target.value)}
                  placeholder="e.g. 12.00"
                  min="0.01"
                  step="0.01"
                  style={inputStyle}
                  required
                />
              </div>
            </div>

            {/* Live total preview */}
            <div style={{
              borderRadius: 14,
              padding: '14px 18px',
              background: total > 0 ? DUCK_LIGHT : '#F8FAF5',
              border: `1.5px solid ${total > 0 ? DUCK_COLOR : '#e8ede8'}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              minHeight: 52,
            }}>
              <div style={{ fontSize: 13, color: total > 0 ? DUCK_DARK : '#9ca39c' }}>
                {total > 0
                  ? `${qty.toLocaleString()} × ৳${rate} =`
                  : (lang === 'en' ? 'Enter quantity and rate to see total' : 'মোট দেখতে পরিমাণ ও দর লিখুন')}
              </div>
              {total > 0 && (
                <div style={{ fontSize: 26, fontWeight: 800, color: '#166534' }}>
                  ৳{total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              )}
            </div>

            {/* ── CUSTOMER INFORMATION ── */}
            <Divider>{lang === 'en' ? 'Customer Information' : 'গ্রাহকের তথ্য'}</Divider>

            {/* Customer Name */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Customer Name *' : 'গ্রাহকের নাম *'}</label>
              <input
                type="text"
                value={form.customer_name}
                onChange={e => set('customer_name', e.target.value)}
                placeholder={lang === 'en' ? 'e.g. Mr. Karim, Dhaka Eggs Ltd.' : 'যেমন: করিম সাহেব, ঢাকা এগ্স লিমিটেড'}
                style={inputStyle}
                required
              />
            </div>

            {/* Customer Type */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Customer Type' : 'গ্রাহকের ধরন'}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {CUSTOMER_TYPES[lang].map(ct => {
                  const active = form.customer_type === ct.value
                  return (
                    <button
                      key={ct.value}
                      type="button"
                      onClick={() => set('customer_type', ct.value)}
                      style={{
                        flex: 1,
                        padding: '10px 6px',
                        borderRadius: 12,
                        border: `2px solid ${active ? DUCK_COLOR : '#e8ede8'}`,
                        background: active ? DUCK_LIGHT : '#fff',
                        color: active ? DUCK_DARK : '#374151',
                        fontWeight: active ? 700 : 500,
                        fontSize: 13,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 3,
                        transition: 'all 0.12s',
                      }}
                    >
                      <span style={{ fontSize: 16 }}>{ct.icon}</span>
                      <span>{ct.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Phone */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Phone Number (optional)' : 'ফোন নম্বর (ঐচ্ছিক)'}</label>
              <input
                type="tel"
                value={form.customer_phone}
                onChange={e => set('customer_phone', e.target.value)}
                placeholder={lang === 'en' ? '01XXXXXXXXX' : '০১XXXXXXXXX'}
                style={inputStyle}
              />
            </div>

            {/* Notes */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Notes (optional)' : 'নোট (ঐচ্ছিক)'}</label>
              <input
                type="text"
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder={lang === 'en'
                  ? 'Delivery location, payment method, advance received...'
                  : 'ডেলিভারি স্থান, পেমেন্ট পদ্ধতি, অগ্রিম...'}
                style={inputStyle}
              />
            </div>

            {/* Error */}
            {error && (
              <div style={{ padding: '10px 14px', background: '#FEF2F2', borderRadius: 8, color: '#DC2626', fontSize: 13, border: '1px solid #FECACA' }}>
                {error}
              </div>
            )}

            {/* Buttons */}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button
                type="button"
                onClick={onClose}
                style={{ flex: 1, padding: '12px', border: '1px solid #e8ede8', borderRadius: 12, background: '#fff', color: '#6b7b6b', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
              >
                {lang === 'en' ? 'Cancel' : 'বাতিল'}
              </button>
              <button
                type="submit"
                disabled={saving || total <= 0}
                style={{
                  flex: 2,
                  padding: '12px',
                  border: 'none',
                  borderRadius: 12,
                  background: saving || total <= 0 ? '#d1d5db' : DUCK_COLOR,
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: saving || total <= 0 ? 'not-allowed' : 'pointer',
                }}
              >
                {saving
                  ? (lang === 'en' ? 'Saving...' : 'সংরক্ষণ হচ্ছে...')
                  : total > 0
                  ? `🥚 ${lang === 'en' ? 'Save Sale' : 'বিক্রি সংরক্ষণ'} — ৳${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                  : (lang === 'en' ? 'Enter quantity & rate' : 'পরিমাণ ও দর লিখুন')}
              </button>
            </div>

          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Helpers ─────────────────────────────────────────────────
function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 11,
      fontWeight: 700,
      color: '#9ca39c',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      borderBottom: '1px solid #e8ede8',
      paddingBottom: 7,
      marginTop: 2,
    }}>
      {children}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: '#374151',
  marginBottom: 5,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #e8ede8',
  borderRadius: 10,
  fontSize: 14,
  color: '#1a2e1a',
  background: '#FAFCFA',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
}
