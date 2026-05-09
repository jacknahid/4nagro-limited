'use client'

import { useState } from 'react'
import AddMedicineModal from './modals/AddMedicineModal'
import LogMovementModal from './modals/LogMovementModal'
import type { Language } from '@/lib/translations'
import type { InventoryData } from './InventoryModule'
import type { InventoryItem } from '@/types'

export default function MedicineTab({ data, lang }: { data: InventoryData; lang: Language }) {
  const [showAdd, setShowAdd] = useState(false)
  const [showLog, setShowLog] = useState<InventoryItem | null>(null)
  const [filterExpiry, setFilterExpiry] = useState<'all' | 'expiring' | 'expired'>('all')

  const today = new Date()
  const in30 = new Date(); in30.setDate(today.getDate() + 30)
  const todayStr = today.toISOString().split('T')[0]

  const medicines = data.items.filter(i => i.category === 'medicine')
  const filtered = medicines.filter(med => {
    const exp = med.medicine_details?.expiry_date
    if (filterExpiry === 'all') return true
    if (!exp) return false
    const expDate = new Date(exp)
    if (filterExpiry === 'expired') return expDate < today
    if (filterExpiry === 'expiring') return expDate >= today && expDate <= in30
    return true
  })

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Expiry filter */}
        <div style={{ display: 'flex', gap: 6 }}>
          {([
            { key: 'all', en: 'All', bn: 'সব' },
            { key: 'expiring', en: 'Expiring Soon', bn: 'শীঘ্রই' },
            { key: 'expired', en: 'Expired', bn: 'মেয়াদ শেষ' },
          ] as const).map(f => (
            <button
              key={f.key}
              onClick={() => setFilterExpiry(f.key)}
              style={{
                padding: '6px 14px', borderRadius: 20, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: filterExpiry === f.key ? '#8B5CF6' : '#F3F4F6',
                color: filterExpiry === f.key ? '#fff' : '#6b7b6b',
              }}
            >
              {lang === 'en' ? f.en : f.bn}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={() => setShowAdd(true)} style={{ padding: '9px 18px', background: '#8B5CF6', border: 'none', borderRadius: 10, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
          + {lang === 'en' ? 'Add Medicine' : 'ওষুধ যোগ'}
        </button>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca39c' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>💊</div>
          <div style={{ fontSize: 14 }}>{lang === 'en' ? 'No medicines added yet.' : 'এখনও কোনো ওষুধ যোগ হয়নি।'}</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(med => {
            const det = med.medicine_details
            const expiry = det?.expiry_date
            const daysLeft = expiry ? Math.ceil((new Date(expiry).getTime() - today.getTime()) / 86400000) : null
            const isExpired = daysLeft !== null && daysLeft < 0
            const isExpiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 30
            const expiryColor = isExpired ? '#DC2626' : isExpiringSoon ? '#F59E0B' : '#22C55E'
            const expiryBg = isExpired ? '#FEF2F2' : isExpiringSoon ? '#FFFBEB' : '#F0FDF4'
            const stock = med.current_stock ?? 0

            return (
              <div
                key={med.id}
                style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e8ede8', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <div style={{ fontSize: 20 }}>💊</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 16, color: '#1a2e1a' }}>{med.name}</div>
                        <div style={{ fontSize: 12, color: '#9ca39c' }}>
                          {stock.toFixed(1)} {med.unit} {lang === 'en' ? 'in stock' : 'স্টকে'}
                        </div>
                      </div>
                    </div>

                    {/* Details grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                      {det?.supplier && <MedInfo label={lang === 'en' ? 'Supplier' : 'সরবরাহকারী'} value={det.supplier} />}
                      {det?.batch_number && <MedInfo label={lang === 'en' ? 'Batch No.' : 'ব্যাচ নং'} value={det.batch_number} />}
                      {det?.dosage_info && <MedInfo label={lang === 'en' ? 'Dosage' : 'ডোজ'} value={det.dosage_info} />}
                      {det?.target_division && <MedInfo label={lang === 'en' ? 'For' : 'কোন বিভাগ'} value={det.target_division} />}
                    </div>

                    {med.notes && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#9ca39c', fontStyle: 'italic' }}>{med.notes}</div>
                    )}
                  </div>

                  {/* Right side: expiry + due date + actions */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end', minWidth: 160 }}>
                    {/* Expiry */}
                    <div style={{ background: expiryBg, borderRadius: 10, padding: '8px 14px', textAlign: 'center', minWidth: 120 }}>
                      <div style={{ fontSize: 10, color: expiryColor, textTransform: 'uppercase', fontWeight: 700 }}>
                        {lang === 'en' ? 'Expiry' : 'মেয়াদ শেষ'}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: expiryColor, marginTop: 2 }}>
                        {expiry ? expiry : (lang === 'en' ? 'N/A' : 'নেই')}
                      </div>
                      {daysLeft !== null && (
                        <div style={{ fontSize: 11, color: expiryColor, marginTop: 1 }}>
                          {isExpired
                            ? (lang === 'en' ? 'EXPIRED' : 'মেয়াদ শেষ')
                            : daysLeft === 0
                            ? (lang === 'en' ? 'Today!' : 'আজ!')
                            : `${daysLeft}d ${lang === 'en' ? 'left' : 'বাকি'}`}
                        </div>
                      )}
                    </div>

                    {/* Next due date */}
                    {det?.next_due_date && (
                      <div style={{ background: '#EDE9FE', borderRadius: 10, padding: '6px 12px', textAlign: 'center', minWidth: 120 }}>
                        <div style={{ fontSize: 10, color: '#7C3AED', textTransform: 'uppercase', fontWeight: 700 }}>
                          {lang === 'en' ? 'Next Due' : 'পরবর্তী'}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#5B21B6', marginTop: 2 }}>{det.next_due_date}</div>
                      </div>
                    )}

                    <button
                      onClick={() => setShowLog(med)}
                      style={{ padding: '7px 16px', border: '1px solid #8B5CF6', borderRadius: 8, background: 'transparent', color: '#8B5CF6', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                    >
                      {lang === 'en' ? '↓ Log Usage' : '↓ ব্যবহার লগ'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showAdd && <AddMedicineModal lang={lang} onClose={() => setShowAdd(false)} onSuccess={data.reload} />}
      {showLog && (
        <LogMovementModal lang={lang} item={showLog} defaultType="usage" onClose={() => setShowLog(null)} onSuccess={data.reload} />
      )}
    </div>
  )
}

function MedInfo({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: '#F8FAF5', borderRadius: 8, padding: '6px 10px' }}>
      <div style={{ fontSize: 10, color: '#9ca39c', textTransform: 'uppercase', marginBottom: 1 }}>{label}</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{value}</div>
    </div>
  )
}
