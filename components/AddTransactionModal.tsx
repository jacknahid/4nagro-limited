'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { divisionsMeta, divisionNames, incomeCategories, expenseCategories } from '@/lib/utils'
import { translations } from '@/lib/translations'
import type { Language } from '@/lib/translations'
import type { TransactionFormData } from '@/types'

interface AddTransactionModalProps {
  lang: Language
  defaultDivisionId?: string
  onClose: () => void
  onSuccess: () => void
}

const defaultForm = (divisionId: string): TransactionFormData => ({
  division_id: divisionId,
  type: 'expense',
  category_name: '',
  amount: '',
  notes: '',
  transaction_date: new Date().toISOString().split('T')[0],
  receipt_url: '',
})

export default function AddTransactionModal({
  lang,
  defaultDivisionId = 'ducknest',
  onClose,
  onSuccess,
}: AddTransactionModalProps) {
  const l = translations[lang]
  const [form, setForm] = useState<TransactionFormData>(defaultForm(defaultDivisionId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const availableCategories =
    form.type === 'income'
      ? incomeCategories[form.division_id] ?? incomeCategories['ducknest']
      : expenseCategories

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.category_name || !form.amount) return

    const amount = parseFloat(form.amount)
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid amount')
      return
    }

    setSaving(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Not authenticated')
      setSaving(false)
      return
    }

    const { error: insertError } = await supabase.from('transactions').insert({
      division_id: form.division_id,
      category_name: form.category_name,
      type: form.type,
      amount,
      transaction_date: form.transaction_date,
      notes: form.notes || null,
      receipt_url: form.receipt_url || null,
      created_by: user.id,
    })

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
    } else {
      onSuccess()
      onClose()
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        backdropFilter: 'blur(4px)',
        fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 20,
          padding: '36px 40px',
          width: 460,
          maxHeight: '90vh',
          overflow: 'auto',
          boxShadow: '0 24px 64px rgba(0,0,0,0.18)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#1a2e1a' }}>{l.addTransaction}</h3>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#9ca39c' }}>
              {lang === 'en' ? 'Record income or expense' : 'আয় বা ব্যয় রেকর্ড করুন'}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f1f5f1',
              border: 'none',
              cursor: 'pointer',
              color: '#6b7b6b',
              padding: '8px',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = '#e5ebe5')}
            onMouseOut={(e) => (e.currentTarget.style.background = '#f1f5f1')}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Date */}
          <Field label={l.date}>
            <input
              type="date"
              value={form.transaction_date}
              onChange={(e) => setForm({ ...form, transaction_date: e.target.value })}
              required
              style={inputStyle}
            />
          </Field>

          {/* Division */}
          <Field label={l.division}>
            <select
              value={form.division_id}
              onChange={(e) => setForm({ ...form, division_id: e.target.value, category_name: '' })}
              style={inputStyle}
            >
              {divisionsMeta.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.icon} {divisionNames[lang][d.id as keyof typeof divisionNames.en]}
                </option>
              ))}
            </select>
          </Field>

          {/* Type toggle */}
          <Field label={l.type}>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['income', 'expense'] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setForm({ ...form, type: tp, category_name: '' })}
                  style={{
                    flex: 1,
                    padding: '10px 16px',
                    borderRadius: 10,
                    border: form.type === tp ? '2px solid' : '1.5px solid #d1d9d1',
                    borderColor:
                      form.type === tp ? (tp === 'income' ? '#22C55E' : '#EF4444') : '#d1d9d1',
                    background:
                      form.type === tp ? (tp === 'income' ? '#F0FDF4' : '#FEF2F2') : '#fff',
                    color:
                      form.type === tp ? (tp === 'income' ? '#166534' : '#991B1B') : '#6b7b6b',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: 14,
                    fontFamily: 'inherit',
                    transition: 'all 0.15s',
                  }}
                >
                  {tp === 'income' ? `↑ ${l.income}` : `↓ ${l.expense}`}
                </button>
              ))}
            </div>
          </Field>

          {/* Category */}
          <Field label={l.category}>
            <select
              value={form.category_name}
              onChange={(e) => setForm({ ...form, category_name: e.target.value })}
              required
              style={inputStyle}
            >
              <option value="">{l.selectCategory}</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </Field>

          {/* Amount */}
          <Field label={`${l.amount} (৳)`}>
            <input
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder={l.enterAmount}
              required
              min="1"
              step="0.01"
              style={inputStyle}
            />
          </Field>

          {/* Notes */}
          <Field label={l.notes}>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={l.enterNotes}
              rows={3}
              style={{ ...inputStyle, resize: 'vertical', minHeight: 72 }}
            />
          </Field>

          {/* Receipt URL */}
          <Field label={l.receipt}>
            <input
              type="url"
              value={form.receipt_url}
              onChange={(e) => setForm({ ...form, receipt_url: e.target.value })}
              placeholder="https://..."
              style={inputStyle}
            />
          </Field>

          {/* Error */}
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#991B1B',
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '11px 16px',
                borderRadius: 10,
                border: '1.5px solid #d1d9d1',
                background: '#fff',
                color: '#4a5a4a',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 14,
                fontFamily: 'inherit',
              }}
            >
              {l.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || !form.category_name || !form.amount}
              style={{
                flex: 2,
                padding: '11px 16px',
                borderRadius: 10,
                border: 'none',
                background:
                  saving || !form.category_name || !form.amount
                    ? '#86efac'
                    : 'linear-gradient(135deg, #22C55E, #16a34a)',
                color: '#fff',
                cursor: saving || !form.category_name || !form.amount ? 'not-allowed' : 'pointer',
                fontWeight: 700,
                fontSize: 14,
                fontFamily: 'inherit',
                boxShadow:
                  saving || !form.category_name || !form.amount
                    ? 'none'
                    : '0 4px 12px rgba(34,197,94,0.3)',
                transition: 'all 0.15s',
              }}
            >
              {saving ? '...' : l.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: '#4a5a4a',
          display: 'block',
          marginBottom: 7,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  borderRadius: 10,
  border: '1.5px solid #d1d9d1',
  fontSize: 14,
  outline: 'none',
  background: '#fafcfa',
  color: '#1a2e1a',
  fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
  boxSizing: 'border-box',
  transition: 'border-color 0.15s',
}
