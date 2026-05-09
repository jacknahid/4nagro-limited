'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Modal, Field, ErrorBox, Buttons, inputStyle } from './AddItemModal'
import type { Language } from '@/lib/translations'

const ACCOUNT_TYPES = {
  en: [
    { value: 'petty_cash', label: '💵 Petty Cash',  desc: 'On-hand farm cash' },
    { value: 'bank',        label: '🏦 Bank Account', desc: 'Bank savings/current' },
    { value: 'bkash',       label: '📱 bKash',        desc: 'bKash mobile banking' },
    { value: 'nagad',       label: '📲 Nagad',         desc: 'Nagad mobile banking' },
    { value: 'other',       label: '💳 Other',         desc: 'Other account type' },
  ],
  bn: [
    { value: 'petty_cash', label: '💵 পেটি ক্যাশ',   desc: 'হাতে নগদ' },
    { value: 'bank',        label: '🏦 ব্যাংক',        desc: 'ব্যাংক সঞ্চয়/চলতি' },
    { value: 'bkash',       label: '📱 বিকাশ',         desc: 'বিকাশ মোবাইল ব্যাংকিং' },
    { value: 'nagad',       label: '📲 নগদ',           desc: 'নগদ মোবাইল ব্যাংকিং' },
    { value: 'other',       label: '💳 অন্যান্য',      desc: 'অন্য ধরনের অ্যাকাউন্ট' },
  ],
}

export default function AddCashAccountModal({ lang, onClose, onSuccess }: {
  lang: Language; onClose: () => void; onSuccess: () => void
}) {
  const supabase = createClient()
  const [form, setForm] = useState({ name: '', account_type: 'petty_cash', provider: '', account_number: '', opening_balance: '0', notes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setError(lang === 'en' ? 'Account name is required.' : 'অ্যাকাউন্টের নাম প্রয়োজন।'); return }
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }
    const { error: err } = await supabase.from('cash_accounts').insert({
      name: form.name.trim(), account_type: form.account_type,
      provider: form.provider.trim() || null, account_number: form.account_number.trim() || null,
      opening_balance: parseFloat(form.opening_balance) || 0,
      notes: form.notes.trim() || null, created_by: user.id,
    })
    setSaving(false)
    if (err) { setError(err.message); return }
    onSuccess(); onClose()
  }

  const types = ACCOUNT_TYPES[lang]
  const showProvider = ['bank', 'other'].includes(form.account_type)
  const showNumber = ['bank', 'bkash', 'nagad', 'other'].includes(form.account_type)

  return (
    <Modal title={`💵 ${lang === 'en' ? 'Add Cash Account' : 'নগদ অ্যাকাউন্ট যোগ'}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Account type selector */}
          <Field label={lang === 'en' ? 'Account Type' : 'অ্যাকাউন্টের ধরন'}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {types.slice(0, 3).map(t => (
                <TypeBtn key={t.value} t={t} active={form.account_type === t.value} onClick={() => set('account_type', t.value)} />
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginTop: 8 }}>
              {types.slice(3).map(t => (
                <TypeBtn key={t.value} t={t} active={form.account_type === t.value} onClick={() => set('account_type', t.value)} />
              ))}
            </div>
          </Field>

          <Field label={lang === 'en' ? 'Account Name *' : 'অ্যাকাউন্টের নাম *'}>
            <input type="text" value={form.name} onChange={e => set('name', e.target.value)}
              placeholder={lang === 'en' ? 'e.g. Farm Petty Cash, Dutch-Bangla Savings' : 'যেমন: ফার্ম পেটি ক্যাশ, ডাচ-বাংলা সঞ্চয়'}
              style={inputStyle} required />
          </Field>

          {showProvider && (
            <Field label={lang === 'en' ? 'Bank / Provider Name' : 'ব্যাংক / প্রদানকারীর নাম'}>
              <input type="text" value={form.provider} onChange={e => set('provider', e.target.value)} placeholder={lang === 'en' ? 'e.g. Dutch-Bangla Bank' : 'যেমন: ডাচ-বাংলা ব্যাংক'} style={inputStyle} />
            </Field>
          )}

          {showNumber && (
            <Field label={lang === 'en' ? 'Account / Phone Number' : 'অ্যাকাউন্ট / ফোন নম্বর'}>
              <input type="text" value={form.account_number} onChange={e => set('account_number', e.target.value)} placeholder={lang === 'en' ? 'Last 4 digits or phone' : 'শেষ ৪ সংখ্যা বা ফোন'} style={inputStyle} />
            </Field>
          )}

          <Field label={lang === 'en' ? 'Opening Balance (৳)' : 'প্রারম্ভিক স্থিতি (৳)'}>
            <input type="number" value={form.opening_balance} onChange={e => set('opening_balance', e.target.value)} placeholder="0.00" min="0" step="0.01" style={inputStyle} />
            <div style={{ fontSize: 11, color: '#9ca39c', marginTop: 4 }}>
              {lang === 'en' ? 'Current amount already in this account before tracking starts.' : 'ট্র্যাকিং শুরুর আগে এই অ্যাকাউন্টে যা আছে।'}
            </div>
          </Field>

          <Field label={lang === 'en' ? 'Notes (optional)' : 'নোট (ঐচ্ছিক)'}>
            <input type="text" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder={lang === 'en' ? 'Purpose, description...' : 'উদ্দেশ্য, বিবরণ...'} style={inputStyle} />
          </Field>

          {error && <ErrorBox msg={error} />}
          <Buttons lang={lang} saving={saving} onClose={onClose} label={lang === 'en' ? '+ Add Account' : '+ অ্যাকাউন্ট যোগ'} />
        </div>
      </form>
    </Modal>
  )
}

function TypeBtn({ t, active, onClick }: { t: { label: string; desc: string }; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button" onClick={onClick}
      style={{
        padding: '10px 8px', borderRadius: 10, textAlign: 'center', cursor: 'pointer',
        border: `2px solid ${active ? '#22C55E' : '#e8ede8'}`,
        background: active ? '#F0FDF4' : '#fff',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 700, color: active ? '#166534' : '#374151' }}>{t.label}</div>
      <div style={{ fontSize: 10, color: '#9ca39c', marginTop: 2 }}>{t.desc}</div>
    </button>
  )
}
