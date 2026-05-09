'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Modal, Field, ErrorBox, Buttons, inputStyle } from './AddItemModal'
import type { Language } from '@/lib/translations'
import type { CashAccount } from '@/types'

const CATEGORIES = {
  en: [
    { value: 'feed_purchase',     label: '🌾 Feed Purchase' },
    { value: 'medicine_purchase', label: '💊 Medicine' },
    { value: 'egg_sales',         label: '🥚 Egg Sales' },
    { value: 'livestock_sales',   label: '🐄 Livestock Sales' },
    { value: 'salary',            label: '👷 Salary / Labour' },
    { value: 'utilities',         label: '💡 Utilities' },
    { value: 'equipment',         label: '🔧 Equipment' },
    { value: 'transport',         label: '🚛 Transport' },
    { value: 'loan',              label: '🏦 Loan / Advance' },
    { value: 'other_income',      label: '💰 Other Income' },
    { value: 'other_expense',     label: '📤 Other Expense' },
  ],
  bn: [
    { value: 'feed_purchase',     label: '🌾 খাদ্য ক্রয়' },
    { value: 'medicine_purchase', label: '💊 ওষুধ' },
    { value: 'egg_sales',         label: '🥚 ডিম বিক্রয়' },
    { value: 'livestock_sales',   label: '🐄 পশু বিক্রয়' },
    { value: 'salary',            label: '👷 বেতন / মজুরি' },
    { value: 'utilities',         label: '💡 ইউটিলিটি' },
    { value: 'equipment',         label: '🔧 সরঞ্জাম' },
    { value: 'transport',         label: '🚛 পরিবহন' },
    { value: 'loan',              label: '🏦 ঋণ / অগ্রিম' },
    { value: 'other_income',      label: '💰 অন্য আয়' },
    { value: 'other_expense',     label: '📤 অন্য খরচ' },
  ],
}

const DIVISION_NAMES: Record<string, { en: string; bn: string }> = {
  ducknest: { en: 'DuckNest 🦆', bn: 'ডাকনেস্ট 🦆' },
  dairy:    { en: 'Dairy 🥛',    bn: 'ডেইরি 🥛' },
  fisheries:{ en: 'Fisheries 🐟',bn: 'মৎস্য 🐟' },
  goat:     { en: 'Goat 🐐',     bn: 'ছাগল 🐐' },
  crops:    { en: 'Crops 🌾',    bn: 'ফসল 🌾' },
}

const DIVISIONS = ['ducknest', 'dairy', 'fisheries', 'goat', 'crops']

export default function AddCashTransactionModal({ lang, accounts, onClose, onSuccess }: {
  lang: Language
  accounts: CashAccount[]
  onClose: () => void
  onSuccess: () => void
}) {
  const supabase = createClient()
  const [form, setForm] = useState({
    account_id: accounts[0]?.id ?? '',
    transaction_type: 'credit' as 'credit' | 'debit',
    amount: '',
    category: '',
    description: '',
    transaction_date: new Date().toISOString().split('T')[0],
    division_id: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const amount = parseFloat(form.amount) || 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.account_id) { setError(lang === 'en' ? 'Please select an account.' : 'অ্যাকাউন্ট নির্বাচন করুন।'); return }
    if (amount <= 0) { setError(lang === 'en' ? 'Amount must be greater than 0.' : 'পরিমাণ ০ এর বেশি হতে হবে।'); return }
    if (!form.description.trim()) { setError(lang === 'en' ? 'Description is required.' : 'বিবরণ প্রয়োজন।'); return }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setSaving(false); return }

    const { error: err } = await supabase.from('cash_transactions').insert({
      account_id: form.account_id,
      transaction_type: form.transaction_type,
      amount,
      category: form.category || null,
      description: form.description.trim(),
      transaction_date: form.transaction_date,
      division_id: form.division_id || null,
      created_by: user.id,
    })

    setSaving(false)
    if (err) { setError(err.message); return }
    onSuccess(); onClose()
  }

  const selectedAccount = accounts.find(a => a.id === form.account_id)
  const cats = CATEGORIES[lang]

  return (
    <Modal title={`💸 ${lang === 'en' ? 'Record Transaction' : 'লেনদেন রেকর্ড'}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Transaction type toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {(['credit', 'debit'] as const).map(type => (
              <button
                key={type}
                type="button"
                onClick={() => set('transaction_type', type)}
                style={{
                  padding: '12px', borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: 'pointer',
                  border: `2px solid ${form.transaction_type === type ? (type === 'credit' ? '#22C55E' : '#EF4444') : '#e8ede8'}`,
                  background: form.transaction_type === type ? (type === 'credit' ? '#F0FDF4' : '#FEF2F2') : '#fff',
                  color: form.transaction_type === type ? (type === 'credit' ? '#166534' : '#DC2626') : '#9ca39c',
                }}
              >
                {type === 'credit'
                  ? (lang === 'en' ? '↑ Credit (Money In)' : '↑ জমা (আয়)')
                  : (lang === 'en' ? '↓ Debit (Money Out)' : '↓ উত্তোলন (ব্যয়)')}
              </button>
            ))}
          </div>

          {/* Account selector */}
          <Field label={lang === 'en' ? 'Account *' : 'অ্যাকাউন্ট *'}>
            <select value={form.account_id} onChange={e => set('account_id', e.target.value)} style={inputStyle}>
              {accounts.length === 0 && <option value="">{lang === 'en' ? 'No accounts yet' : 'কোনো অ্যাকাউন্ট নেই'}</option>}
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} — ৳{(acc.current_balance ?? 0).toLocaleString('en')}
                </option>
              ))}
            </select>
            {selectedAccount && (
              <div style={{ fontSize: 11, color: '#9ca39c', marginTop: 4 }}>
                {lang === 'en' ? 'Current balance' : 'বর্তমান স্থিতি'}: ৳{(selectedAccount.current_balance ?? 0).toLocaleString('en', { minimumFractionDigits: 2 })}
              </div>
            )}
          </Field>

          {/* Amount + Date */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label={lang === 'en' ? 'Amount (৳) *' : 'পরিমাণ (৳) *'}>
              <input
                type="number" value={form.amount} onChange={e => set('amount', e.target.value)}
                placeholder="0.00" min="0.01" step="0.01" style={inputStyle} required
              />
            </Field>
            <Field label={lang === 'en' ? 'Date *' : 'তারিখ *'}>
              <input
                type="date" value={form.transaction_date} onChange={e => set('transaction_date', e.target.value)}
                style={inputStyle} max={new Date().toISOString().split('T')[0]}
              />
            </Field>
          </div>

          {/* Amount preview */}
          {amount > 0 && (
            <div style={{
              background: form.transaction_type === 'credit' ? '#F0FDF4' : '#FEF2F2',
              border: `1px solid ${form.transaction_type === 'credit' ? '#86EFAC' : '#FECACA'}`,
              borderRadius: 10, padding: '10px 14px', display: 'flex', justifyContent: 'space-between',
            }}>
              <span style={{ fontSize: 13, color: form.transaction_type === 'credit' ? '#166534' : '#DC2626' }}>
                {form.transaction_type === 'credit' ? (lang === 'en' ? '↑ Adding to account' : '↑ অ্যাকাউন্টে যোগ') : (lang === 'en' ? '↓ Deducting from account' : '↓ অ্যাকাউন্ট থেকে বিয়োগ')}
              </span>
              <span style={{ fontSize: 16, fontWeight: 800, color: form.transaction_type === 'credit' ? '#166534' : '#DC2626' }}>
                {form.transaction_type === 'credit' ? '+' : '-'}৳{amount.toLocaleString('en', { minimumFractionDigits: 2 })}
              </span>
            </div>
          )}

          {/* Description */}
          <Field label={lang === 'en' ? 'Description *' : 'বিবরণ *'}>
            <input
              type="text" value={form.description} onChange={e => set('description', e.target.value)}
              placeholder={lang === 'en' ? 'What is this transaction for?' : 'এই লেনদেনের উদ্দেশ্য কী?'}
              style={inputStyle} required
            />
          </Field>

          {/* Category */}
          <Field label={lang === 'en' ? 'Category (optional)' : 'বিভাগ (ঐচ্ছিক)'}>
            <select value={form.category} onChange={e => set('category', e.target.value)} style={inputStyle}>
              <option value="">{lang === 'en' ? '— Select category —' : '— বিভাগ বেছে নিন —'}</option>
              {cats.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </Field>

          {/* Division */}
          <Field label={lang === 'en' ? 'Division (optional)' : 'বিভাগ (ঐচ্ছিক)'}>
            <select value={form.division_id} onChange={e => set('division_id', e.target.value)} style={inputStyle}>
              <option value="">{lang === 'en' ? '— General / Company-wide —' : '— সাধারণ —'}</option>
              {DIVISIONS.map(d => (
                <option key={d} value={d}>{DIVISION_NAMES[d]?.[lang] ?? d}</option>
              ))}
            </select>
          </Field>

          {error && <ErrorBox msg={error} />}
          <Buttons
            lang={lang} saving={saving} onClose={onClose}
            label={lang === 'en'
              ? (form.transaction_type === 'credit' ? '+ Record Credit' : '+ Record Debit')
              : (form.transaction_type === 'credit' ? '+ জমা রেকর্ড' : '+ উত্তোলন রেকর্ড')}
          />
        </div>
      </form>
    </Modal>
  )
}
