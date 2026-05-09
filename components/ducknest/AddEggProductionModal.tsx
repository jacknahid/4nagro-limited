'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Language } from '@/lib/translations'
import type { DuckBatch } from '@/types'

interface AddEggProductionModalProps {
  lang: Language
  batches: DuckBatch[]
  onClose: () => void
  onSuccess: () => void
}

const DUCK_COLOR = '#F59E0B'

export default function AddEggProductionModal({ lang, batches, onClose, onSuccess }: AddEggProductionModalProps) {
  const supabase = createClient()

  const [form, setForm] = useState({
    batch_id: batches[0]?.id ?? '',
    production_date: new Date().toISOString().split('T')[0],
    total_eggs: '',
    broken_eggs: '0',
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const totalNum = parseInt(form.total_eggs) || 0
  const brokenNum = parseInt(form.broken_eggs) || 0
  const sellable = Math.max(0, totalNum - brokenNum)

  const selectedBatch = batches.find(b => b.id === form.batch_id)
  const layRate = selectedBatch && selectedBatch.current_count > 0 && totalNum > 0
    ? Math.min(((totalNum / selectedBatch.current_count) * 100), 100).toFixed(1)
    : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.batch_id) { setError(lang === 'en' ? 'Please select a batch.' : 'অনুগ্রহ করে একটি ব্যাচ নির্বাচন করুন।'); return }
    if (totalNum < 0) { setError(lang === 'en' ? 'Egg count cannot be negative.' : 'ডিমের সংখ্যা নেতিবাচক হতে পারে না।'); return }
    if (brokenNum > totalNum) { setError(lang === 'en' ? 'Broken eggs cannot exceed total eggs.' : 'ভাঙা ডিম মোট ডিমের বেশি হতে পারে না।'); return }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }

    const { error: err } = await supabase.from('egg_production').upsert({
      batch_id: form.batch_id,
      production_date: form.production_date,
      total_eggs: totalNum,
      broken_eggs: brokenNum,
      notes: form.notes.trim() || null,
      created_by: user.id,
    }, { onConflict: 'batch_id,production_date' })

    setSaving(false)
    if (err) { setError(err.message); return }
    onSuccess()
    onClose()
  }

  if (batches.length === 0) {
    return (
      <div
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}
        onClick={e => e.target === e.currentTarget && onClose()}
      >
        <div style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 400, textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 14 }}>🦆</div>
          <h3 style={{ margin: '0 0 8px', color: '#1a2e1a' }}>
            {lang === 'en' ? 'No Active Batches' : 'কোনো সক্রিয় ব্যাচ নেই'}
          </h3>
          <p style={{ color: '#9ca39c', fontSize: 14, marginBottom: 20 }}>
            {lang === 'en'
              ? 'Please add a duck batch before logging egg production.'
              : 'ডিম লগ করার আগে একটি ব্যাচ যোগ করুন।'}
          </p>
          <button onClick={onClose} style={{ padding: '10px 24px', background: DUCK_COLOR, border: 'none', borderRadius: 10, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
            {lang === 'en' ? 'OK' : 'ঠিক আছে'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 460, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1a2e1a' }}>
              🥚 {lang === 'en' ? 'Log Egg Production' : 'ডিম উৎপাদন লগ'}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#9ca39c' }}>
              {lang === 'en' ? 'Record daily egg collection' : 'দৈনিক ডিম সংগ্রহ রেকর্ড করুন'}
            </p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#e8ede8', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Batch */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Select Batch *' : 'ব্যাচ নির্বাচন *'}</label>
              <select value={form.batch_id} onChange={e => set('batch_id', e.target.value)} style={inputStyle}>
                {batches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.current_count} {lang === 'en' ? 'ducks' : 'হাঁস'})
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Collection Date *' : 'সংগ্রহের তারিখ *'}</label>
              <input
                type="date"
                value={form.production_date}
                onChange={e => set('production_date', e.target.value)}
                style={inputStyle}
                max={new Date().toISOString().split('T')[0]}
                required
              />
              <div style={{ fontSize: 11, color: '#9ca39c', marginTop: 4 }}>
                {lang === 'en'
                  ? 'If a log already exists for this date and batch, it will be updated.'
                  : 'এই তারিখে ইতিমধ্যে লগ থাকলে আপডেট হবে।'}
              </div>
            </div>

            {/* Egg counts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'Total Eggs *' : 'মোট ডিম *'}</label>
                <input
                  type="number"
                  value={form.total_eggs}
                  onChange={e => set('total_eggs', e.target.value)}
                  placeholder="0"
                  min="0"
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'Broken / Cracked' : 'ভাঙা / ফাটা'}</label>
                <input
                  type="number"
                  value={form.broken_eggs}
                  onChange={e => set('broken_eggs', e.target.value)}
                  placeholder="0"
                  min="0"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Live preview */}
            {totalNum > 0 && (
              <div style={{ background: '#FFFBEB', border: `1px solid ${DUCK_COLOR}`, borderRadius: 12, padding: '12px 16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: 10, color: '#92400E', textTransform: 'uppercase', marginBottom: 2 }}>
                    {lang === 'en' ? 'Total' : 'মোট'}
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#92400E' }}>{totalNum}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: '#166534', textTransform: 'uppercase', marginBottom: 2 }}>
                    {lang === 'en' ? 'Sellable' : 'বিক্রযোগ্য'}
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#166534' }}>{sellable}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: '#6b7b6b', textTransform: 'uppercase', marginBottom: 2 }}>
                    {lang === 'en' ? 'Lay Rate' : 'উৎপাদন হার'}
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: layRate && Number(layRate) >= 70 ? '#166534' : '#92400E' }}>
                    {layRate ? `${layRate}%` : '—'}
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Notes (optional)' : 'নোট (ঐচ্ছিক)'}</label>
              <input
                type="text"
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder={lang === 'en' ? 'Vaccine day, weather, observations...' : 'টিকার দিন, আবহাওয়া, পর্যবেক্ষণ...'}
                style={inputStyle}
              />
            </div>

            {error && (
              <div style={{ padding: '10px 14px', background: '#FEF2F2', borderRadius: 8, color: '#DC2626', fontSize: 13, border: '1px solid #FECACA' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="button" onClick={onClose} style={{ flex: 1, padding: '11px', border: '1px solid #e8ede8', borderRadius: 10, background: '#fff', color: '#6b7b6b', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                {lang === 'en' ? 'Cancel' : 'বাতিল'}
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{ flex: 2, padding: '11px', border: 'none', borderRadius: 10, background: saving ? '#d97706' : DUCK_COLOR, color: '#fff', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer' }}
              >
                {saving
                  ? (lang === 'en' ? 'Saving...' : 'সংরক্ষণ হচ্ছে...')
                  : (lang === 'en' ? '🥚 Save Production Log' : '🥚 উৎপাদন সংরক্ষণ')
                }
              </button>
            </div>
          </div>
        </form>
      </div>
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
