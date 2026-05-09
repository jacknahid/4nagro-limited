'use client'

import { useState } from 'react'
import { formatBDTFull } from '@/lib/utils'
import AddCashAccountModal from './modals/AddCashAccountModal'
import AddCashTransactionModal from './modals/AddCashTransactionModal'
import type { Language } from '@/lib/translations'
import type { InventoryData } from './InventoryModule'
import type { CashTransaction } from '@/types'

const ACCOUNT_ICONS: Record<string, string> = {
  petty_cash: '💵', bank: '🏦', bkash: '📱', nagad: '📲', other: '💳',
}

const ACCOUNT_COLORS: Record<string, string> = {
  petty_cash: '#22C55E', bank: '#3B82F6', bkash: '#EC4899', nagad: '#F59E0B', other: '#8B5CF6',
}

export default function CashTab({ data, lang }: { data: InventoryData; lang: Language }) {
  const [showAddAccount, setShowAddAccount] = useState(false)
  const [showAddTx, setShowAddTx] = useState(false)
  const [filterAccount, setFilterAccount] = useState<string>('all')
  const [filterType, setFilterType] = useState<'all' | 'credit' | 'debit'>('all')

  const totalBalance = data.cashAccounts.reduce((s, a) => s + (a.current_balance ?? 0), 0)

  const filteredTx: CashTransaction[] = data.cashTransactions.filter(tx => {
    if (filterAccount !== 'all' && tx.account_id !== filterAccount) return false
    if (filterType !== 'all' && tx.transaction_type !== filterType) return false
    return true
  })

  return (
    <div>
      {/* Total balance banner */}
      <div style={{ background: 'linear-gradient(135deg, #166534, #22C55E)', borderRadius: 16, padding: '20px 24px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {lang === 'en' ? 'Total Cash Position' : 'মোট নগদ অবস্থান'}
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: '#fff', marginTop: 4 }}>
            {formatBDTFull(totalBalance)}
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>
            {data.cashAccounts.length} {lang === 'en' ? 'accounts' : 'অ্যাকাউন্ট'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setShowAddTx(true)} style={{ padding: '9px 18px', background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.4)', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            + {lang === 'en' ? 'Record' : 'রেকর্ড'}
          </button>
          <button onClick={() => setShowAddAccount(true)} style={{ padding: '9px 18px', background: '#fff', border: 'none', borderRadius: 10, color: '#166534', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            + {lang === 'en' ? 'Add Account' : 'অ্যাকাউন্ট'}
          </button>
        </div>
      </div>

      {/* Account cards */}
      {data.cashAccounts.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14, marginBottom: 24 }}>
          {data.cashAccounts.map(acc => {
            const color = ACCOUNT_COLORS[acc.account_type] ?? '#6b7b6b'
            const balance = acc.current_balance ?? 0
            return (
              <div
                key={acc.id}
                onClick={() => setFilterAccount(filterAccount === acc.id ? 'all' : acc.id)}
                style={{
                  background: '#fff', borderRadius: 14, padding: '16px 18px',
                  border: `2px solid ${filterAccount === acc.id ? color : '#e8ede8'}`,
                  cursor: 'pointer', transition: 'all 0.15s',
                  boxShadow: filterAccount === acc.id ? `0 4px 12px ${color}30` : '0 1px 3px rgba(0,0,0,0.05)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <span style={{ fontSize: 24 }}>{ACCOUNT_ICONS[acc.account_type] ?? '💳'}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 12, textTransform: 'uppercase',
                    background: `${color}18`, color,
                  }}>
                    {acc.account_type.replace('_', ' ')}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#1a2e1a', marginBottom: 4 }}>{acc.name}</div>
                {acc.provider && <div style={{ fontSize: 11, color: '#9ca39c', marginBottom: 6 }}>{acc.provider}</div>}
                <div style={{ fontSize: 22, fontWeight: 800, color: balance >= 0 ? color : '#DC2626' }}>
                  {formatBDTFull(balance)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {data.cashAccounts.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca39c', marginBottom: 20 }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>💵</div>
          <div style={{ fontSize: 14 }}>{lang === 'en' ? 'No accounts yet. Add one to start tracking cash.' : 'কোনো অ্যাকাউন্ট নেই।'}</div>
        </div>
      )}

      {/* Transaction ledger */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e8ede8', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e8ede8', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1a2e1a', flex: 1 }}>
            {lang === 'en' ? 'Transaction Ledger' : 'লেনদেন খাতা'}
          </h4>
          {/* Account filter pills */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <FilterPill label={lang === 'en' ? 'All' : 'সব'} active={filterType === 'all'} color="#6b7b6b" onClick={() => setFilterType('all')} />
            <FilterPill label={lang === 'en' ? '↑ Credit' : '↑ জমা'} active={filterType === 'credit'} color="#22C55E" onClick={() => setFilterType('credit')} />
            <FilterPill label={lang === 'en' ? '↓ Debit' : '↓ উত্তোলন'} active={filterType === 'debit'} color="#EF4444" onClick={() => setFilterType('debit')} />
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div style={{ padding: '40px 0', textAlign: 'center', color: '#9ca39c', fontSize: 13 }}>
            {lang === 'en' ? 'No transactions yet.' : 'কোনো লেনদেন নেই।'}
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8FAF5' }}>
                {[
                  lang === 'en' ? 'Date' : 'তারিখ',
                  lang === 'en' ? 'Account' : 'অ্যাকাউন্ট',
                  lang === 'en' ? 'Description' : 'বিবরণ',
                  lang === 'en' ? 'Category' : 'বিভাগ',
                  lang === 'en' ? 'Type' : 'ধরন',
                  lang === 'en' ? 'Amount' : 'পরিমাণ',
                ].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, color: '#6b7b6b', fontWeight: 600, textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredTx.map((tx, i) => (
                <tr key={tx.id} style={{ borderBottom: i < filteredTx.length - 1 ? '1px solid #f0f4f0' : 'none', background: i % 2 === 1 ? '#fafcfa' : '#fff' }}>
                  <td style={{ padding: '10px 14px', color: '#6b7b6b' }}>{tx.transaction_date}</td>
                  <td style={{ padding: '10px 14px', color: '#374151', fontWeight: 500 }}>
                    {tx.cash_accounts?.name ?? '—'}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#1a2e1a', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tx.description}</td>
                  <td style={{ padding: '10px 14px', color: '#9ca39c' }}>{tx.category ?? '—'}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700,
                      background: tx.transaction_type === 'credit' ? '#DCFCE7' : '#FEF2F2',
                      color: tx.transaction_type === 'credit' ? '#166534' : '#DC2626',
                    }}>
                      {tx.transaction_type === 'credit' ? '↑' : '↓'} {tx.transaction_type}
                    </span>
                  </td>
                  <td style={{ padding: '10px 14px', fontWeight: 700, fontSize: 14, color: tx.transaction_type === 'credit' ? '#166534' : '#DC2626' }}>
                    {tx.transaction_type === 'credit' ? '+' : '-'}{formatBDTFull(tx.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAddAccount && <AddCashAccountModal lang={lang} onClose={() => setShowAddAccount(false)} onSuccess={data.reload} />}
      {showAddTx && <AddCashTransactionModal lang={lang} accounts={data.cashAccounts} onClose={() => setShowAddTx(false)} onSuccess={data.reload} />}
    </div>
  )
}

function FilterPill({ label, active, color, onClick }: { label: string; active: boolean; color: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '5px 12px', borderRadius: 20, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer',
        background: active ? color : '#F3F4F6',
        color: active ? '#fff' : '#6b7b6b',
      }}
    >
      {label}
    </button>
  )
}
