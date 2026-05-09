'use client'

import { useState } from 'react'
import { formatBDTFull, getDivisionMeta, divisionNames } from '@/lib/utils'
import { translations } from '@/lib/translations'
import type { Language } from '@/lib/translations'
import type { Transaction } from '@/types'

interface TransactionTableProps {
  transactions: Transaction[]
  lang: Language
  title?: string
  showDivision?: boolean
  onAddClick?: () => void
  addButtonColor?: string
  emptyMessage?: string
  onDelete?: (tx: Transaction) => Promise<void>
}

export default function TransactionTable({
  transactions,
  lang,
  title,
  showDivision = true,
  onAddClick,
  addButtonColor = '#22C55E',
  emptyMessage,
  onDelete,
}: TransactionTableProps) {
  const l = translations[lang]
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const handleDelete = async (tx: Transaction) => {
    if (!onDelete) return
    setDeletingId(tx.id)
    try {
      await onDelete(tx)
    } finally {
      setDeletingId(null)
      setConfirmId(null)
    }
  }

  const colCount = (showDivision ? 6 : 5) + (onDelete ? 1 : 0)

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 16,
        padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        border: '1px solid #e8ede8',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1a2e1a' }}>
          {title || l.recentTransactions}
        </h3>
        {onAddClick && (
          <button
            onClick={onAddClick}
            style={{
              background: addButtonColor,
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              padding: '9px 18px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontFamily: 'inherit',
              boxShadow: `0 2px 8px ${addButtonColor}44`,
              transition: 'all 0.15s',
            }}
            onMouseOver={(e) => (e.currentTarget.style.opacity = '0.9')}
            onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
          >
            + {l.addTransaction}
          </button>
        )}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 2px' }}>
          <thead>
            <tr style={{ textAlign: 'left' }}>
              {[
                l.date,
                ...(showDivision ? [l.division] : []),
                l.category,
                l.type,
                l.amount,
                l.notes,
                ...(onDelete ? [''] : []),
              ].map((h, i) => (
                <th
                  key={i}
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#6b7b6b',
                    borderBottom: '1.5px solid #e8ede8',
                    whiteSpace: 'nowrap',
                    textAlign: h === '' ? 'right' : 'left',
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 && (
              <tr>
                <td
                  colSpan={colCount}
                  style={{
                    padding: '32px 12px',
                    textAlign: 'center',
                    color: '#9ca39c',
                    fontSize: 14,
                  }}
                >
                  {emptyMessage || l.noTransactions}
                </td>
              </tr>
            )}
            {transactions.map((tx) => {
              const divMeta = getDivisionMeta(tx.division_id)
              const divName = divMeta
                ? divisionNames[lang][tx.division_id as keyof typeof divisionNames.en]
                : tx.division_id
              const isConfirming = confirmId === tx.id
              const isDeleting = deletingId === tx.id

              return (
                <tr
                  key={tx.id}
                  style={{ transition: 'background 0.1s', cursor: 'default' }}
                  onMouseOver={(e) => (e.currentTarget.style.background = '#f8faf5')}
                  onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  {/* Date */}
                  <td style={{ padding: '10px 12px', fontSize: 13, color: '#4a5a4a', whiteSpace: 'nowrap' }}>
                    {tx.transaction_date}
                  </td>

                  {/* Division tag */}
                  {showDivision && (
                    <td style={{ padding: '10px 12px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 10px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 500,
                          background: divMeta?.bgLight ?? '#F3F4F6',
                          color: divMeta?.color ?? '#374151',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {divMeta?.icon} {divName}
                      </span>
                    </td>
                  )}

                  {/* Category */}
                  <td style={{ padding: '10px 12px', fontSize: 13, color: '#4a5a4a' }}>
                    {tx.category_name || '—'}
                  </td>

                  {/* Type badge */}
                  <td style={{ padding: '10px 12px' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '3px 10px',
                        borderRadius: 20,
                        fontSize: 12,
                        fontWeight: 600,
                        background: tx.type === 'income' ? '#DCFCE7' : '#FEE2E2',
                        color: tx.type === 'income' ? '#166534' : '#991B1B',
                      }}
                    >
                      {tx.type === 'income' ? l.income : l.expense}
                    </span>
                  </td>

                  {/* Amount */}
                  <td
                    style={{
                      padding: '10px 12px',
                      fontSize: 14,
                      fontWeight: 700,
                      color: tx.type === 'income' ? '#166534' : '#991B1B',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatBDTFull(tx.amount)}
                  </td>

                  {/* Notes */}
                  <td
                    style={{
                      padding: '10px 12px',
                      fontSize: 13,
                      color: '#6b7b6b',
                      maxWidth: 200,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tx.notes || '—'}
                  </td>

                  {/* Delete action */}
                  {onDelete && (
                    <td style={{ padding: '6px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {isConfirming ? (
                        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                          <span style={{ fontSize: 12, color: '#EF4444', fontWeight: 600 }}>
                            {lang === 'en' ? 'Delete?' : 'মুছবেন?'}
                          </span>
                          <button
                            onClick={() => handleDelete(tx)}
                            disabled={isDeleting}
                            style={{
                              background: '#EF4444', color: '#fff', border: 'none',
                              borderRadius: 6, padding: '3px 10px', cursor: 'pointer',
                              fontWeight: 600, fontSize: 11, fontFamily: 'inherit',
                            }}
                          >
                            {isDeleting
                              ? (lang === 'en' ? '...' : '...')
                              : (lang === 'en' ? 'Yes' : 'হ্যাঁ')}
                          </button>
                          <button
                            onClick={() => setConfirmId(null)}
                            style={{
                              background: '#e8ede8', color: '#4a5a4a', border: 'none',
                              borderRadius: 6, padding: '3px 10px', cursor: 'pointer',
                              fontWeight: 600, fontSize: 11, fontFamily: 'inherit',
                            }}
                          >
                            {lang === 'en' ? 'No' : 'না'}
                          </button>
                        </span>
                      ) : (
                        <button
                          onClick={() => setConfirmId(tx.id)}
                          title={lang === 'en' ? 'Delete' : 'মুছুন'}
                          style={{
                            background: 'transparent', border: '1px solid #e8ede8',
                            borderRadius: 7, padding: '4px 8px', cursor: 'pointer',
                            color: '#9ca39c', fontSize: 13, lineHeight: 1,
                            transition: 'all 0.15s', fontFamily: 'inherit',
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.background = '#FEF2F2'
                            e.currentTarget.style.borderColor = '#FECACA'
                            e.currentTarget.style.color = '#EF4444'
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = 'transparent'
                            e.currentTarget.style.borderColor = '#e8ede8'
                            e.currentTarget.style.color = '#9ca39c'
                          }}
                        >
                          🗑
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
