'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Language } from '@/lib/translations'

interface AddBatchModalProps {
  lang: Language
  onClose: () => void
  onSuccess: () => void
}

const DUCK_COLOR = '#F59E0B'
const DUCK_DARK = '#92400E'

const BREEDS = [
  'Khaki Campbell',
  'Indian Runner',
  'Desi Duck',
  'White Pekin',
  'Muscovy',
  'Other',
]

export default function AddBatchModal({ lang, onClose, onSuccess }: AddBatchModalProps) {
  const supabase = createClient()

  const [form, setForm] = useState({
    name: '',
    breed: 'Khaki Campbell',
    acquisition_date: new Date().toISOString().split('T')[0],
    initial_count: '',
    current_count: '',
    acquisition_cost: '',
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => {
    setForm(prev => {
      const next = { ...prev, [k]: v }
      // Auto-fill current_count from initial_count if not manually changed
      if (k === 'initial_count' && prev.current_count === prev.initial_count) {
        next.current_count = v
      }
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.name.trim()) { setError(lang === 'en' ? 'Batch name is required.' : 'ব্যাচের নাম প্রয়োজন।'); return }
    const initial = parseInt(form.initial_count)
    const current = parseInt(form.current_count || form.initial_count)
    if (isNaN(initial) || initial <= 0) { setError(lang === 'en' ? 'Duck count must be greater than 0.' : 'হাঁসের সংখ্যা ০ এর বেশি হতে হবে।'); return }
    if (isNaN(current) || current < 0) { setError(lang === 'en' ? 'Current count cannot be negative.' : 'বর্তমান সংখ্যা নেতিবাচক হতে পারে না।'); return }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }

    const { error: err } = await supabase.from('duck_batches').insert({
      name: form.name.trim(),
      breed: form.breed,
      acquisition_date: form.acquisition_date,
      initial_count: initial,
      current_count: current,
      acquisition_cost: parseFloat(form.acquisition_cost || '0') || 0,
      notes: form.notes.trim() || null,
      status: 'active',
      created_by: user.id,
    })

    setSaving(false)
    if (err) { setError(err.message); return }
    onSuccess()
    onClose()
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 500, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1a2e1a' }}>
              🦆 {lang === 'en' ? 'Add Duck Batch' : 'নতুন ব্যাচ যোগ'}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#9ca39c' }}>
              {lang === 'en' ? 'Register a new flock of ducks' : 'নতুন হাঁসের দল নিবন্ধন করুন'}
            </p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#e8ede8', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Batch Name */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Batch Name *' : 'ব্যাচের নাম *'}</label>
              <input
                type="text"
                value={form.name}
                onChange={e => set('name', e.target.value)}
                placeholder={lang === 'en' ? 'e.g. Batch A — Khaki Campbell' : 'যেমন: ব্যাচ A — খাকি ক্যাম্পবেল'}
                style={inputStyle}
                required
              />
            </div>

            {/* Breed */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Breed' : 'প্রজাতি'}</label>
              <select value={form.breed} onChange={e => set('breed', e.target.value)} style={inputStyle}>
                {BREEDS.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            {/* Acquisition Date */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Acquisition Date' : 'ক্রয়ের তারিখ'}</label>
              <input
                type="date"
                value={form.acquisition_date}
                onChange={e => set('acquisition_date', e.target.value)}
                style={inputStyle}
              />
            </div>

            {/* Count row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'Initial Count *' : 'প্রাথমিক সংখ্যা *'}</label>
                <input
                  type="number"
                  value={form.initial_count}
                  onChange={e => set('initial_count', e.target.value)}
                  placeholder="e.g. 150"
                  min="1"
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>{lang === 'en' ? 'Current Count' : 'বর্তমান সংখ্যা'}</label>
                <input
                  type="number"
                  value={form.current_count}
                  onChange={e => set('current_count', e.target.value)}
                  placeholder={lang === 'en' ? 'Same as initial' : 'প্রাথমিকের মতো'}
                  min="0"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Acquisition Cost */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Acquisition Cost (৳)' : 'ক্রয় মূল্য (৳)'}</label>
              <input
                type="number"
                value={form.acquisition_cost}
                onChange={e => set('acquisition_cost', e.target.value)}
                placeholder="0.00"
                min="0"
                style={inputStyle}
              />
            </div>

            {/* Notes */}
            <div>
              <label style={labelStyle}>{lang === 'en' ? 'Notes (optional)' : 'নোট (ঐচ্ছিক)'}</label>
              <textarea
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder={lang === 'en' ? 'Source, health status, feed type...' : 'উৎস, স্বাস্থ্য অবস্থা, খাদ্য প্রকার...'}
                rows={2}
                style={{ ...inputStyle, resize: 'vertical' }}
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
                  : (lang === 'en' ? '+ Add Batch' : '+ ব্যাচ যোগ করুন')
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
