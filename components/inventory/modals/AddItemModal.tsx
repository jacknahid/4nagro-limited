'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { divisionsMeta } from '@/lib/utils'
import type { Language } from '@/lib/translations'

type Category = 'feed' | 'medicine' | 'tool' | 'accessory' | 'other'

const UNITS = ['kg', 'g', 'L', 'mL', 'piece', 'pack', 'bag', 'bottle', 'vial', 'box', 'roll']
const DIVISION_NAMES: Record<string, { en: string; bn: string }> = {
  ducknest: { en: 'DuckNest 🦆', bn: 'ডাকনেস্ট 🦆' },
  dairy:    { en: 'Dairy 🥛',    bn: 'ডেইরি 🥛' },
  fisheries:{ en: 'Fisheries 🐟',bn: 'মৎস্য 🐟' },
  goat:     { en: 'Goat 🐐',     bn: 'ছাগল 🐐' },
  crops:    { en: 'Crops 🌾',    bn: 'ফসল 🌾' },
}

export default function AddItemModal({ lang, defaultCategory, onClose, onSuccess }: {
  lang: Language; defaultCategory: Category; onClose: () => void; onSuccess: () => void
}) {
  const supabase = createClient()
  const [form, setForm] = useState({ name: '', category: defaultCategory, unit: defaultCategory === 'feed' ? 'kg' : defaultCategory === 'medicine' ? 'vial' : 'piece', division_id: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setError(lang === 'en' ? 'Name is required.' : 'নাম প্রয়োজন।'); return }
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }
    const { error: err } = await supabase.from('inventory_items').insert({
      name: form.name.trim(), category: form.category, unit: form.unit,
      division_id: form.division_id || null, notes: form.notes.trim() || null, created_by: user.id,
    })
    setSaving(false)
    if (err) { setError(err.message); return }
    onSuccess(); onClose()
  }

  const catOptions: { value: Category; en: string; bn: string }[] = [
    { value: 'feed', en: '🌾 Feed', bn: '🌾 খাদ্য' },
    { value: 'medicine', en: '💊 Medicine', bn: '💊 ওষুধ' },
    { value: 'tool', en: '🔧 Tool', bn: '🔧 সরঞ্জাম' },
    { value: 'accessory', en: '🪣 Accessory', bn: '🪣 আনুষাঙ্গিক' },
    { value: 'other', en: '📦 Other', bn: '📦 অন্যান্য' },
  ]

  return (
    <Modal title={lang === 'en' ? 'Add Inventory Item' : 'আইটেম যোগ করুন'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field label={lang === 'en' ? 'Item Name *' : 'আইটেমের নাম *'}>
            <input type="text" value={form.name} onChange={e => set('name', e.target.value)} placeholder={lang === 'en' ? 'e.g. Layer Feed, Duck Vaccine' : 'যেমন: লেয়ার ফিড, হাঁসের টিকা'} style={inputStyle} required />
          </Field>

          <Field label={lang === 'en' ? 'Category' : 'বিভাগ'}>
            <select value={form.category} onChange={e => set('category', e.target.value)} style={inputStyle}>
              {catOptions.map(o => <option key={o.value} value={o.value}>{lang === 'en' ? o.en : o.bn}</option>)}
            </select>
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label={lang === 'en' ? 'Unit' : 'একক'}>
              <select value={form.unit} onChange={e => set('unit', e.target.value)} style={inputStyle}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </Field>
            <Field label={lang === 'en' ? 'Division (optional)' : 'ডিভিশন (ঐচ্ছিক)'}>
              <select value={form.division_id} onChange={e => set('division_id', e.target.value)} style={inputStyle}>
                <option value="">{lang === 'en' ? '— Shared / Company-wide —' : '— শেয়ারড —'}</option>
                {divisionsMeta.map(d => <option key={d.id} value={d.id}>{DIVISION_NAMES[d.id]?.[lang] ?? d.id}</option>)}
              </select>
            </Field>
          </div>

          <Field label={lang === 'en' ? 'Notes (optional)' : 'নোট (ঐচ্ছিক)'}>
            <input type="text" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder={lang === 'en' ? 'Brand, description...' : 'ব্র্যান্ড, বিবরণ...'} style={inputStyle} />
          </Field>

          {error && <ErrorBox msg={error} />}
          <Buttons lang={lang} saving={saving} onClose={onClose} />
        </div>
      </form>
    </Modal>
  )
}

// ── Shared sub-components ────────────────────────────────────
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 480, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1a2e1a' }}>{title}</h3>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#e8ede8', cursor: 'pointer', fontSize: 16 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</label>
      {children}
    </div>
  )
}

export function ErrorBox({ msg }: { msg: string }) {
  return <div style={{ padding: '10px 14px', background: '#FEF2F2', borderRadius: 8, color: '#DC2626', fontSize: 13, border: '1px solid #FECACA' }}>{msg}</div>
}

export function Buttons({ lang, saving, onClose, label }: { lang: Language; saving: boolean; onClose: () => void; label?: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
      <button type="button" onClick={onClose} style={{ flex: 1, padding: '11px', border: '1px solid #e8ede8', borderRadius: 10, background: '#fff', color: '#6b7b6b', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
        {lang === 'en' ? 'Cancel' : 'বাতিল'}
      </button>
      <button type="submit" disabled={saving} style={{ flex: 2, padding: '11px', border: 'none', borderRadius: 10, background: saving ? '#9ca39c' : '#22C55E', color: '#fff', fontWeight: 700, fontSize: 14, cursor: saving ? 'not-allowed' : 'pointer' }}>
        {saving ? (lang === 'en' ? 'Saving...' : 'সংরক্ষণ...') : (label ?? (lang === 'en' ? 'Save' : 'সংরক্ষণ'))}
      </button>
    </div>
  )
}

export const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', border: '1px solid #e8ede8', borderRadius: 10,
  fontSize: 14, color: '#1a2e1a', background: '#FAFCFA', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
}
