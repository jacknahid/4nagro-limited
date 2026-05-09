'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatBDTFull } from '@/lib/utils'
import { translations } from '@/lib/translations'
import FeedTab from './FeedTab'
import MedicineTab from './MedicineTab'
import EggStockTab from './EggStockTab'
import ToolsTab from './ToolsTab'
import CashTab from './CashTab'
import type { Language } from '@/lib/translations'
import type { InventoryItem, InventoryMovement, CashAccount, CashTransaction, MedicineDetail } from '@/types'

type Tab = 'overview' | 'feed' | 'medicine' | 'eggs' | 'tools' | 'cash'

const INV_COLOR = '#22C55E'

export interface InventoryData {
  items: InventoryItem[]
  movements: InventoryMovement[]
  cashAccounts: CashAccount[]
  cashTransactions: CashTransaction[]
  reload: () => void
}

export default function InventoryModule({ lang }: { lang: Language }) {
  const l = translations[lang]
  const supabase = createClient()
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [items, setItems] = useState<InventoryItem[]>([])
  const [movements, setMovements] = useState<InventoryMovement[]>([])
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([])
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [itemsRes, movementsRes, accountsRes, txRes] = await Promise.all([
        supabase.from('inventory_items').select('*, medicine_details(*)').order('category').order('name'),
        supabase.from('inventory_movements').select('*, inventory_items(name, unit, category)').order('movement_date', { ascending: false }).limit(200),
        supabase.from('cash_accounts').select('*').order('created_at'),
        supabase.from('cash_transactions').select('*, cash_accounts(name, account_type)').order('transaction_date', { ascending: false }).limit(200),
      ])

      // Compute stock for each item
      const rawItems = (itemsRes.data ?? []) as InventoryItem[]
      const rawMovements = (movementsRes.data ?? []) as InventoryMovement[]

      const enrichedItems = rawItems.map(item => {
        const itemMovements = rawMovements.filter(m => m.item_id === item.id)
        const stockIn = itemMovements
          .filter(m => m.movement_type === 'purchase' || m.movement_type === 'adjustment')
          .reduce((s, m) => s + Number(m.quantity), 0)
        const stockOut = itemMovements
          .filter(m => m.movement_type === 'usage' || m.movement_type === 'loss')
          .reduce((s, m) => s + Number(m.quantity), 0)
        return { ...item, stock_in: stockIn, stock_out: stockOut, current_stock: stockIn - stockOut }
      })

      // Compute balance for each cash account
      const rawAccounts = (accountsRes.data ?? []) as CashAccount[]
      const rawTx = (txRes.data ?? []) as CashTransaction[]
      const enrichedAccounts = rawAccounts.map(acc => {
        const accTx = rawTx.filter(t => t.account_id === acc.id)
        const credits = accTx.filter(t => t.transaction_type === 'credit').reduce((s, t) => s + Number(t.amount), 0)
        const debits = accTx.filter(t => t.transaction_type === 'debit').reduce((s, t) => s + Number(t.amount), 0)
        return { ...acc, current_balance: Number(acc.opening_balance) + credits - debits }
      })

      setItems(enrichedItems)
      setMovements(rawMovements)
      setCashAccounts(enrichedAccounts)
      setCashTransactions(rawTx)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  // ─── Overview KPIs ───────────────────────────────────────
  const feedItems = items.filter(i => i.category === 'feed')
  const medicineItems = items.filter(i => i.category === 'medicine')
  const toolItems = items.filter(i => i.category === 'tool' || i.category === 'accessory' || i.category === 'other')

  const totalCash = cashAccounts.reduce((s, a) => s + (a.current_balance ?? 0), 0)
  const totalFeedStock = feedItems.reduce((s, i) => s + (i.current_stock ?? 0), 0)
  const totalToolQty = toolItems.reduce((s, i) => s + (i.current_stock ?? 0), 0)

  // Medicine expiring in 30 days
  const today = new Date()
  const in30 = new Date(); in30.setDate(today.getDate() + 30)
  const expiringMeds = medicineItems.filter(i => {
    const d = i.medicine_details?.expiry_date
    if (!d) return false
    const exp = new Date(d)
    return exp <= in30
  })

  // Recent movements (last 8)
  const recentMovements = movements.slice(0, 8)

  const tabs: { key: Tab; en: string; bn: string; icon: string }[] = [
    { key: 'overview', en: 'Overview',  bn: 'ওভারভিউ',   icon: '📊' },
    { key: 'feed',     en: 'Feed',      bn: 'খাদ্য',      icon: '🌾' },
    { key: 'medicine', en: 'Medicine',  bn: 'ওষুধ',       icon: '💊' },
    { key: 'eggs',     en: 'Egg Stock', bn: 'ডিম স্টক',   icon: '🥚' },
    { key: 'tools',    en: 'Tools',     bn: 'সরঞ্জাম',    icon: '🔧' },
    { key: 'cash',     en: 'Cash',      bn: 'নগদ',         icon: '💵' },
  ]

  const invData: InventoryData = { items, movements, cashAccounts, cashTransactions, reload: loadData }

  return (
    <div>
      {/* ─── Header ─────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>📦</div>
          <div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#1a2e1a' }}>
              {lang === 'en' ? 'Inventory' : 'ইনভেন্টরি'}
            </h2>
            <span style={{ fontSize: 13, color: '#6b7b6b' }}>
              {lang === 'en' ? 'Feed · Medicine · Tools · Cash · Eggs' : 'খাদ্য · ওষুধ · সরঞ্জাম · নগদ · ডিম'}
            </span>
          </div>
        </div>
      </div>

      {/* ─── Tab Bar ─────────────────────────────── */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 24, borderBottom: '2px solid #e8ede8', overflowX: 'auto' }}>
        {tabs.map(tab => {
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '10px 18px',
                border: 'none',
                borderBottom: active ? `3px solid ${INV_COLOR}` : '3px solid transparent',
                background: 'none',
                color: active ? '#166534' : '#6b7b6b',
                fontWeight: active ? 700 : 500,
                fontSize: 13.5,
                cursor: 'pointer',
                marginBottom: -2,
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s',
              }}
            >
              <span>{tab.icon}</span>
              {lang === 'en' ? tab.en : tab.bn}
            </button>
          )
        })}
      </div>

      {/* ─── Tab Content ─────────────────────────── */}
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#9ca39c', fontSize: 14 }}>
          {translations[lang].loading}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <OverviewTab
              totalCash={totalCash}
              totalFeedStock={totalFeedStock}
              totalToolQty={totalToolQty}
              feedItems={feedItems}
              medicineItems={medicineItems}
              toolItems={toolItems}
              expiringMeds={expiringMeds}
              cashAccounts={cashAccounts}
              recentMovements={recentMovements}
              lang={lang}
              onTabChange={setActiveTab}
            />
          )}
          {activeTab === 'feed'     && <FeedTab     data={invData} lang={lang} />}
          {activeTab === 'medicine' && <MedicineTab  data={invData} lang={lang} />}
          {activeTab === 'eggs'     && <EggStockTab  lang={lang} />}
          {activeTab === 'tools'    && <ToolsTab     data={invData} lang={lang} />}
          {activeTab === 'cash'     && <CashTab      data={invData} lang={lang} />}
        </>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Overview Tab
// ─────────────────────────────────────────────────────────────
function OverviewTab({
  totalCash, totalFeedStock, totalToolQty,
  feedItems, medicineItems, toolItems, expiringMeds,
  cashAccounts, recentMovements, lang, onTabChange,
}: {
  totalCash: number
  totalFeedStock: number
  totalToolQty: number
  feedItems: InventoryItem[]
  medicineItems: InventoryItem[]
  toolItems: InventoryItem[]
  expiringMeds: InventoryItem[]
  cashAccounts: CashAccount[]
  recentMovements: InventoryMovement[]
  lang: Language
  onTabChange: (tab: Tab) => void
}) {
  const today = new Date().toISOString().split('T')[0]

  const kpis = [
    { icon: '💵', label: lang === 'en' ? 'Total Cash' : 'মোট নগদ', value: formatBDTFull(totalCash), sub: `${cashAccounts.length} ${lang === 'en' ? 'accounts' : 'অ্যাকাউন্ট'}`, color: '#F59E0B', tab: 'cash' as Tab },
    { icon: '🌾', label: lang === 'en' ? 'Feed Items' : 'খাদ্য আইটেম', value: `${feedItems.length}`, sub: `${totalFeedStock.toFixed(1)} ${lang === 'en' ? 'total stock' : 'মোট স্টক'}`, color: '#22C55E', tab: 'feed' as Tab },
    { icon: '💊', label: lang === 'en' ? 'Medicines' : 'ওষুধ', value: `${medicineItems.length}`, sub: expiringMeds.length > 0 ? `⚠️ ${expiringMeds.length} ${lang === 'en' ? 'expiring soon' : 'শীঘ্রই মেয়াদ শেষ'}` : (lang === 'en' ? 'All OK' : 'সব ঠিক আছে'), color: '#8B5CF6', tab: 'medicine' as Tab },
    { icon: '🔧', label: lang === 'en' ? 'Tools' : 'সরঞ্জাম', value: `${toolItems.length}`, sub: `${totalToolQty.toFixed(0)} ${lang === 'en' ? 'total qty' : 'মোট পরিমাণ'}`, color: '#3B82F6', tab: 'tools' as Tab },
  ]

  return (
    <div>
      {/* KPI cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        {kpis.map(k => (
          <div
            key={k.label}
            onClick={() => onTabChange(k.tab)}
            style={{ background: '#fff', borderRadius: 16, padding: '18px 20px', border: '1px solid #e8ede8', borderTop: `4px solid ${k.color}`, cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', transition: 'box-shadow 0.15s' }}
            onMouseOver={e => (e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)')}
            onMouseOut={e => (e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)')}
          >
            <div style={{ fontSize: 22, marginBottom: 8 }}>{k.icon}</div>
            <div style={{ fontSize: 11, color: '#6b7b6b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{k.label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#1a2e1a', lineHeight: 1 }}>{k.value}</div>
            <div style={{ fontSize: 11, color: '#9ca39c', marginTop: 5 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Cash account balances */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e8ede8' }}>
          <h4 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1a2e1a' }}>
            💵 {lang === 'en' ? 'Cash Accounts' : 'নগদ অ্যাকাউন্ট'}
          </h4>
          {cashAccounts.length === 0 ? (
            <div style={{ color: '#9ca39c', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>
              {lang === 'en' ? 'No accounts yet' : 'কোনো অ্যাকাউন্ট নেই'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cashAccounts.map(acc => (
                <div key={acc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#F8FAF5', borderRadius: 10 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#1a2e1a' }}>{acc.name}</div>
                    <div style={{ fontSize: 11, color: '#9ca39c', textTransform: 'uppercase' }}>{acc.account_type.replace('_', ' ')}</div>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: (acc.current_balance ?? 0) >= 0 ? '#166534' : '#DC2626' }}>
                    {formatBDTFull(acc.current_balance ?? 0)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Medicine expiry warnings */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e8ede8' }}>
          <h4 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1a2e1a' }}>
            💊 {lang === 'en' ? 'Medicine Expiry Status' : 'ওষুধের মেয়াদ অবস্থা'}
          </h4>
          {medicineItems.length === 0 ? (
            <div style={{ color: '#9ca39c', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>
              {lang === 'en' ? 'No medicines added' : 'কোনো ওষুধ যোগ হয়নি'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {medicineItems.slice(0, 6).map(med => {
                const expiry = med.medicine_details?.expiry_date
                const daysLeft = expiry ? Math.ceil((new Date(expiry).getTime() - new Date(today).getTime()) / 86400000) : null
                const statusColor = daysLeft === null ? '#9ca39c' : daysLeft < 0 ? '#DC2626' : daysLeft <= 7 ? '#EF4444' : daysLeft <= 30 ? '#F59E0B' : '#22C55E'
                const statusBg = daysLeft === null ? '#F9FAFB' : daysLeft < 0 ? '#FEF2F2' : daysLeft <= 7 ? '#FEF2F2' : daysLeft <= 30 ? '#FFFBEB' : '#F0FDF4'
                return (
                  <div key={med.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: statusBg, borderRadius: 10 }}>
                    <div style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>{med.name}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: statusColor }}>
                      {daysLeft === null ? (lang === 'en' ? 'No expiry' : 'মেয়াদ নেই') :
                       daysLeft < 0 ? (lang === 'en' ? 'EXPIRED' : 'মেয়াদ শেষ') :
                       daysLeft === 0 ? (lang === 'en' ? 'Today!' : 'আজ!') :
                       `${daysLeft}d`}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent movements */}
      {recentMovements.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e8ede8', marginTop: 20 }}>
          <h4 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1a2e1a' }}>
            🔄 {lang === 'en' ? 'Recent Movements' : 'সাম্প্রতিক মুভমেন্ট'}
          </h4>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e8ede8' }}>
                {[lang === 'en' ? 'Date' : 'তারিখ', lang === 'en' ? 'Item' : 'আইটেম', lang === 'en' ? 'Type' : 'ধরন', lang === 'en' ? 'Qty' : 'পরিমাণ', lang === 'en' ? 'Notes' : 'নোট'].map(h => (
                  <th key={h} style={{ padding: '6px 12px', textAlign: 'left', fontSize: 11, color: '#9ca39c', textTransform: 'uppercase', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentMovements.map((m, i) => {
                const isIn = m.movement_type === 'purchase' || m.movement_type === 'adjustment'
                return (
                  <tr key={m.id} style={{ borderBottom: i < recentMovements.length - 1 ? '1px solid #f0f4f0' : 'none' }}>
                    <td style={{ padding: '8px 12px', color: '#6b7b6b' }}>{m.movement_date}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 600, color: '#1a2e1a' }}>{m.inventory_items?.name ?? '—'}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700, background: isIn ? '#DCFCE7' : '#FEF2F2', color: isIn ? '#166534' : '#DC2626' }}>
                        {isIn ? '↑' : '↓'} {m.movement_type}
                      </span>
                    </td>
                    <td style={{ padding: '8px 12px', fontWeight: 600, color: isIn ? '#166534' : '#DC2626' }}>
                      {isIn ? '+' : '-'}{m.quantity} {m.inventory_items?.unit}
                    </td>
                    <td style={{ padding: '8px 12px', color: '#9ca39c', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.notes ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
