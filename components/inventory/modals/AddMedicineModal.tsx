'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { divisionsMeta } from '@/lib/utils'
import { Modal, Field, ErrorBox, Buttons, inputStyle } from './AddItemModal'
import type { Language } from '@/lib/translations'

const UNITS = ['vial', 'bottle', 'pack', 'kg', 'g', 'L', 'mL', 'piece']
const DIVISION_NAMES: Record<string, { en: string; bn: string }> = {
  ducknest: { en: 'DuckNest 🦆', bn: 'ডাকনেস্ট 🦆' },
  dairy:    { en: 'Dairy 🥛',    bn: 'ডেইরি 🥛' },
  fisheries:{ en: 'Fisheries 🐟',bn: 'মৎস্য 🐟' },
  goat:     { en: 'Goat 🐐',     bn: 'ছাগল 🐐' },
  crops:    { en: 'Crops 🌾',    bn: 'ফসল 🌾' },
}

export default function AddMedicineModal({ lang, onClose, onSuccess }: {
  lang: Language; onClose: () => void; onSuccess: () => void
}) {
  const supabase = createClient()
  const [form, setForm] = useState({
    name: '', unit: 'vial', division_id: '', notes: '',
    // medicine details
    supplier: '', batch_number: '', expiry_date: '', dosage_info: '',
    target_division: '', next_due_date: '',
    // initial stock
    initial_qty: '', unit_cost: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setError(lang === 'en' ? 'Medicine name is required.' : 'ওষুধের নাম প্রয়োজন।'); return }
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }

    // 1. Create inventory item
    const { data: itemData, error: itemErr } = await supabase.from('inventory_items').insert({
      name: form.name.trim(), category: 'medicine', unit: form.unit,
      division_id: form.division_id || null, notes: form.notes.trim() || null, created_by: user.id,
    }).select('id').single()
    if (itemErr) { setError(itemErr.message); setSaving(false); return }

    // 2. Create medicine details
    const { error: detErr } = await supabase.from('medicine_details').insert({
      item_id: itemData.id,
      supplier: form.supplier.trim() || null,
      batch_number: form.batch_number.trim() || null,
      expiry_date: form.expiry_date || null,
      dosage_info: form.dosage_info.trim() || null,
      target_division: form.target_division || null,
      next_due_date: form.next_due_date || null,
      created_by: user.id,
    })
    if (detErr) { setError(detErr.message); setSaving(false); return }

    // 3. Log initial purchase if qty given
    const qty = parseFloat(form.initial_qty)
    if (qty > 0) {
      const cost = parseFloat(form.unit_cost) || 0
      await supabase.from('inventory_movements').insert({
        item_id: itemData.id, movement_type: 'purchase',
        quantity: qty, unit_cost: cost > 0 ? cost : null, total_cost: cost > 0 ? qty * cost : null,
        movement_date: new Date().toISOString().split('T')[0],
        notes: lang === 'en' ? 'Initial stock' : 'প্রারম্ভিক স্টক',
        created_by: user.id,
      })
    }

    setSaving(false)
    onSuccess(); onClose()
  }

  return (
    <Modal title={`💊 ${lang === 'en' ? 'Add Medicine / Vaccine' : 'ওষুধ / টিকা যোগ'}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          <Divider>{lang === 'en' ? 'Basic Info' : 'মূল তথ্য'}</Divider>

          <Field label={lang === 'en' ? 'Medicine / Vaccine Name *' : 'ওষুধ / টিকার নাম *'}>
            <input type="text" value={form.name} onChange={e => set('name', e.target.value)} placeholder={lang === 'en' ? 'e.g. Duck Plague Vaccine, Tylosin' : 'যেমন: হাঁসের প্লেগ টিকা, টাইলোসিন'} style={inputStyle} required />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label={lang === 'en' ? 'Unit' : 'একক'}>
              <select value={form.unit} onChange={e => set('unit', e.target.value)} style={inputStyle}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </Field>
            <Field label={lang === 'en' ? 'For Division' : 'কোন বিভাগের জন্য'}>
              <select value={form.division_id} onChange={e => set('division_id', e.target.value)} style={inputStyle}>
                <option value="">{lang === 'en' ? '— All / Shared —' : '— সব বিভাগ —'}</option>
                {divisionsMeta.map(d => <option key={d.id} value={d.id}>{DIVISION_NAMES[d.id]?.[lang] ?? d.id}</option>)}
              </select>
            </Field>
          </div>

          <Divider>{lang === 'en' ? 'Medicine Details' : 'ওষুধের বিবরণ'}</Divider>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label={lang === 'en' ? 'Supplier' : 'সরবরাহকারী'}>
              <input type="text" value={form.supplier} onChange={e => set('supplier', e.target.value)} placeholder={lang === 'en' ? 'Company / shop name' : 'কোম্পানি / দোকানের নাম'} style={inputStyle} />
            </Field>
            <Field label={lang === 'en' ? 'Batch Number' : 'ব্যাচ নম্বর'}>
              <input type="text" value={form.batch_number} onChange={e => set('batch_number', e.target.value)} placeholder="e.g. BN2026-01" style={inputStyle} />
            </Field>
            <Field label={lang === 'en' ? 'Expiry Date' : 'মেয়াদ শেষের তারিখ'}>
              <input type="date" value={form.expiry_date} onChange={e => set('expiry_date', e.target.value)} style={inputStyle} />
            </Field>
            <Field label={lang === 'en' ? 'Next Due Date' : 'পরবর্তী ব্যবহারের তারিখ'}>
              <input type="date" value={form.next_due_date} onChange={e => set('next_due_date', e.target.value)} style={inputStyle} />
            </Field>
          </div>

          <Field label={lang === 'en' ? 'Dosage Info' : 'ডোজের তথ্য'}>
            <input type="text" value={form.dosage_info} onChange={e => set('dosage_info', e.target.value)} placeholder={lang === 'en' ? 'e.g. 1ml per 10 ducks, subcutaneous' : 'যেমন: প্রতি ১০টি হাঁসে ১ মিলি, ত্বকের নিচে'} style={inputStyle} />
          </Field>

          <Divider>{lang === 'en' ? 'Initial Stock (optional)' : 'প্রারম্ভিক স্টক (ঐচ্ছিক)'}</Divider>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label={lang === 'en' ? `Quantity (${form.unit})` : `পরিমাণ (${form.unit})`}>
              <input type="number" value={form.initial_qty} onChange={e => set('initial_qty', e.target.value)} placeholder="0" min="0" step="0.01" style={inputStyle} />
            </Field>
            <Field label={lang === 'en' ? 'Cost per unit (৳)' : 'একক মূল্য (৳)'}>
              <input type="number" value={form.unit_cost} onChange={e => set('unit_cost', e.target.value)} placeholder="0.00" min="0" step="0.01" style={inputStyle} />
            </Field>
          </div>

          {error && <ErrorBox msg={error} />}
          <Buttons lang={lang} saving={saving} onClose={onClose} label={lang === 'en' ? '+ Add Medicine' : '+ ওষুধ যোগ করুন'} />
        </div>
      </form>
    </Modal>
  )
}

function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca39c', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid #e8ede8', paddingBottom: 6, marginTop: 4 }}>
      {children}
    </div>
  )
}
