'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatBDTFull } from '@/lib/utils'
import type { Language } from '@/lib/translations'
import type { InventoryItem, InventoryMovement, MedicineDetail, DuckBatch, EggProduction } from '@/types'

// ─── Constants ─────────────────────────────────────────────
const GREEN = '#22C55E'
const GREEN_DARK = '#166534'
const GREEN_LIGHT = '#F0FDF4'
const RED = '#EF4444'
const YELLOW = '#F59E0B'
const GRAY = '#6b7b6b'

const DIVISIONS = [
  { id: 'ducknest', en: 'DuckNest', bn: 'ডাকনেস্ট', icon: '🦆' },
  { id: 'dairy', en: 'Dairy', bn: 'ডেইরি', icon: '🥛' },
  { id: 'fisheries', en: 'Fisheries', bn: 'মৎস্য', icon: '🐟' },
  { id: 'goat', en: 'Goat', bn: 'ছাগল', icon: '🐐' },
  { id: 'crops', en: 'Crops', bn: 'ফসল', icon: '🌾' },
]

const T = {
  en: {
    dailyLog: 'Daily Log',
    subtitle: 'Record your daily farm activities in one place',
    today: 'Today',
    date: 'Date',
    feedConsumption: '🌾 Feed Consumption',
    feedDesc: 'Log how much feed each division used today',
    medicineVaccine: '💊 Medicine & Vaccines',
    medDesc: 'Log doses given and see upcoming schedules',
    eggCollection: '🥚 Egg Collection',
    eggDesc: 'Record eggs collected from each batch today',
    item: 'Item',
    qty: 'Qty',
    unit: 'Unit',
    log: 'Log',
    logged: '✓ Logged',
    noFeedItems: 'No feed items yet. Add feed items in Inventory first.',
    noMedicine: 'No medicine items yet. Add medicine in Inventory first.',
    noBatches: 'No active duck batches yet.',
    totalEggs: 'Total Eggs',
    broken: 'Broken',
    batch: 'Batch',
    ducks: 'Ducks',
    schedule: 'Schedule',
    overdue: 'OVERDUE',
    dueToday: 'DUE TODAY',
    upcoming: 'Upcoming',
    noDue: 'No scheduled doses',
    daysLeft: 'days left',
    dose: 'Dose',
    lastUsed: 'Last used',
    never: 'Never',
    todaySummary: "📋 Today's Summary",
    feedLogged: 'feed logs',
    medicineLogged: 'medicine doses',
    eggsCollected: 'eggs collected',
    allDone: 'All caught up for today!',
    logMore: 'Keep logging to complete your daily tasks',
    notes: 'Notes (optional)',
    save: 'Save',
    saving: 'Saving...',
  },
  bn: {
    dailyLog: 'দৈনিক লগ',
    subtitle: 'আপনার দৈনিক ফার্ম কার্যক্রম এক জায়গায় রেকর্ড করুন',
    today: 'আজ',
    date: 'তারিখ',
    feedConsumption: '🌾 খাদ্য ব্যবহার',
    feedDesc: 'প্রতিটি বিভাগে আজ কতটুকু খাদ্য ব্যবহার হয়েছে',
    medicineVaccine: '💊 ওষুধ ও টিকা',
    medDesc: 'ডোজ দিন এবং আগামী সময়সূচী দেখুন',
    eggCollection: '🥚 ডিম সংগ্রহ',
    eggDesc: 'আজ প্রতিটি ব্যাচ থেকে সংগৃহীত ডিম রেকর্ড করুন',
    item: 'আইটেম',
    qty: 'পরিমাণ',
    unit: 'একক',
    log: 'লগ',
    logged: '✓ লগ হয়েছে',
    noFeedItems: 'কোনো খাদ্য আইটেম নেই। আগে ইনভেন্টরিতে যোগ করুন।',
    noMedicine: 'কোনো ওষুধ নেই। আগে ইনভেন্টরিতে যোগ করুন।',
    noBatches: 'কোনো সক্রিয় হাঁসের ব্যাচ নেই।',
    totalEggs: 'মোট ডিম',
    broken: 'ভাঙা',
    batch: 'ব্যাচ',
    ducks: 'হাঁস',
    schedule: 'সময়সূচী',
    overdue: 'বিলম্বিত',
    dueToday: 'আজ দিতে হবে',
    upcoming: 'আসন্ন',
    noDue: 'কোনো নির্ধারিত ডোজ নেই',
    daysLeft: 'দিন বাকি',
    dose: 'ডোজ',
    lastUsed: 'সর্বশেষ ব্যবহার',
    never: 'কখনও না',
    todaySummary: '📋 আজকের সারসংক্ষেপ',
    feedLogged: 'খাদ্য লগ',
    medicineLogged: 'ওষুধ ডোজ',
    eggsCollected: 'ডিম সংগ্রহ',
    allDone: 'আজকের জন্য সব হয়ে গেছে!',
    logMore: 'দৈনিক কাজ সম্পূর্ণ করতে লগ করতে থাকুন',
    notes: 'নোট (ঐচ্ছিক)',
    save: 'সংরক্ষণ',
    saving: 'সংরক্ষণ হচ্ছে...',
  },
}

// ─── Styles ────────────────────────────────────────────────
const cardStyle: React.CSSProperties = {
  background: '#fff', borderRadius: 16, padding: 24,
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #e8ede8', marginBottom: 20,
}

const sectionTitle: React.CSSProperties = {
  fontSize: 18, fontWeight: 700, color: '#1a2e1a', margin: '0 0 4px',
}

const sectionDesc: React.CSSProperties = {
  fontSize: 13, color: GRAY, margin: '0 0 18px',
}

const inputStyle: React.CSSProperties = {
  padding: '8px 12px', borderRadius: 8, border: '1.5px solid #d1d9d1',
  fontSize: 13, outline: 'none', background: '#fafcfa', color: '#1a2e1a',
  fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
  width: '100%', boxSizing: 'border-box',
}

const logBtnStyle: React.CSSProperties = {
  padding: '7px 16px', borderRadius: 8, border: 'none',
  fontWeight: 600, fontSize: 12, cursor: 'pointer',
  fontFamily: 'inherit', transition: 'all 0.15s',
}

// ─── Types ─────────────────────────────────────────────────
interface FeedItem extends InventoryItem {
  lastMovement?: InventoryMovement
}

interface MedicineItem extends InventoryItem {
  medicine_details?: MedicineDetail
  lastMovement?: InventoryMovement
}

// ─── Main Component ────────────────────────────────────────
export default function DailyLogModule({ lang }: { lang: Language }) {
  const l = T[lang]
  const supabase = createClient()
  const todayStr = new Date().toISOString().split('T')[0]

  const [date, setDate] = useState(todayStr)
  const [userId, setUserId] = useState<string | null>(null)

  // Data
  const [feedItems, setFeedItems] = useState<FeedItem[]>([])
  const [medicineItems, setMedicineItems] = useState<MedicineItem[]>([])
  const [batches, setBatches] = useState<DuckBatch[]>([])
  const [todayEggLogs, setTodayEggLogs] = useState<EggProduction[]>([])

  // Form state
  const [feedQty, setFeedQty] = useState<Record<string, string>>({})
  const [feedNotes, setFeedNotes] = useState<Record<string, string>>({})
  const [feedSaving, setFeedSaving] = useState<Record<string, boolean>>({})
  const [feedDone, setFeedDone] = useState<Record<string, boolean>>({})

  const [medQty, setMedQty] = useState<Record<string, string>>({})
  const [medNotes, setMedNotes] = useState<Record<string, string>>({})
  const [medSaving, setMedSaving] = useState<Record<string, boolean>>({})
  const [medDone, setMedDone] = useState<Record<string, boolean>>({})

  const [eggTotal, setEggTotal] = useState<Record<string, string>>({})
  const [eggBroken, setEggBroken] = useState<Record<string, string>>({})
  const [eggSaving, setEggSaving] = useState<Record<string, boolean>>({})
  const [eggDone, setEggDone] = useState<Record<string, boolean>>({})

  // Today's counts for summary
  const [todayFeedCount, setTodayFeedCount] = useState(0)
  const [todayMedCount, setTodayMedCount] = useState(0)
  const [todayEggCount, setTodayEggCount] = useState(0)

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setUserId(user.id)

    // Feed items
    const { data: items } = await supabase.from('inventory_items').select('*').eq('category', 'feed')
    const feedList = (items ?? []) as InventoryItem[]

    // Last movement per feed item
    const { data: movements } = await supabase
      .from('inventory_movements')
      .select('*')
      .in('item_id', feedList.map(i => i.id))
      .eq('movement_type', 'usage')
      .order('movement_date', { ascending: false })

    const mvMap: Record<string, InventoryMovement> = {}
    ;(movements ?? []).forEach((m: InventoryMovement) => {
      if (!mvMap[m.item_id]) mvMap[m.item_id] = m
    })

    setFeedItems(feedList.map(f => ({ ...f, lastMovement: mvMap[f.id] })))

    // Medicine items with details
    const { data: medItems } = await supabase
      .from('inventory_items')
      .select('*, medicine_details(*)')
      .eq('category', 'medicine')

    const { data: medMv } = await supabase
      .from('inventory_movements')
      .select('*')
      .in('item_id', (medItems ?? []).map((i: InventoryItem) => i.id))
      .eq('movement_type', 'usage')
      .order('movement_date', { ascending: false })

    const medMvMap: Record<string, InventoryMovement> = {}
    ;(medMv ?? []).forEach((m: InventoryMovement) => {
      if (!medMvMap[m.item_id]) medMvMap[m.item_id] = m
    })

    setMedicineItems((medItems ?? []).map((m: MedicineItem) => ({ ...m, lastMovement: medMvMap[m.id] })))

    // Duck batches (active)
    const { data: batchData } = await supabase
      .from('duck_batches')
      .select('*')
      .eq('status', 'active')
      .order('name')

    setBatches((batchData ?? []) as DuckBatch[])

    // Today's egg logs
    const { data: eggData } = await supabase
      .from('egg_production')
      .select('*')
      .eq('production_date', date)

    setTodayEggLogs((eggData ?? []) as EggProduction[])

    // Pre-fill egg forms from existing data
    const eggT: Record<string, string> = {}
    const eggB: Record<string, string> = {}
    const eggD: Record<string, boolean> = {}
    ;(eggData ?? []).forEach((e: EggProduction) => {
      eggT[e.batch_id] = String(e.total_eggs)
      eggB[e.batch_id] = String(e.broken_eggs)
      eggD[e.batch_id] = true
    })
    setEggTotal(eggT)
    setEggBroken(eggB)
    setEggDone(eggD)

    // Today's movement counts
    const { data: todayFeed } = await supabase
      .from('inventory_movements')
      .select('id')
      .eq('movement_type', 'usage')
      .eq('movement_date', date)
      .in('item_id', feedList.map(i => i.id))

    const { data: todayMed } = await supabase
      .from('inventory_movements')
      .select('id')
      .eq('movement_type', 'usage')
      .eq('movement_date', date)
      .in('item_id', (medItems ?? []).map((i: InventoryItem) => i.id))

    setTodayFeedCount((todayFeed ?? []).length)
    setTodayMedCount((todayMed ?? []).length)
    setTodayEggCount((eggData ?? []).reduce((s: number, e: EggProduction) => s + e.total_eggs, 0))
  }, [date])

  useEffect(() => { loadData() }, [loadData])

  // ─── Feed: log usage ─────────────────────────────────────
  const logFeed = async (item: FeedItem) => {
    const qty = parseFloat(feedQty[item.id] || '0')
    if (qty <= 0 || !userId) return
    setFeedSaving(p => ({ ...p, [item.id]: true }))

    await supabase.from('inventory_movements').insert({
      item_id: item.id,
      movement_type: 'usage',
      quantity: qty,
      movement_date: date,
      division_id: item.division_id,
      notes: feedNotes[item.id] || null,
      created_by: userId,
    })

    setFeedSaving(p => ({ ...p, [item.id]: false }))
    setFeedDone(p => ({ ...p, [item.id]: true }))
    setFeedQty(p => ({ ...p, [item.id]: '' }))
    setFeedNotes(p => ({ ...p, [item.id]: '' }))
    setTodayFeedCount(c => c + 1)
  }

  // ─── Medicine: log dose ──────────────────────────────────
  const logMedicine = async (item: MedicineItem) => {
    const qty = parseFloat(medQty[item.id] || '0')
    if (qty <= 0 || !userId) return
    setMedSaving(p => ({ ...p, [item.id]: true }))

    await supabase.from('inventory_movements').insert({
      item_id: item.id,
      movement_type: 'usage',
      quantity: qty,
      movement_date: date,
      division_id: item.division_id,
      notes: medNotes[item.id] || null,
      created_by: userId,
    })

    setMedSaving(p => ({ ...p, [item.id]: false }))
    setMedDone(p => ({ ...p, [item.id]: true }))
    setMedQty(p => ({ ...p, [item.id]: '' }))
    setMedNotes(p => ({ ...p, [item.id]: '' }))
    setTodayMedCount(c => c + 1)
  }

  // ─── Eggs: log production ────────────────────────────────
  const logEggs = async (batch: DuckBatch) => {
    const total = parseInt(eggTotal[batch.id] || '0')
    if (total <= 0 || !userId) return
    const broken = parseInt(eggBroken[batch.id] || '0')
    setEggSaving(p => ({ ...p, [batch.id]: true }))

    await supabase.from('egg_production').upsert({
      batch_id: batch.id,
      production_date: date,
      total_eggs: total,
      broken_eggs: broken,
      created_by: userId,
    }, { onConflict: 'batch_id,production_date' })

    setEggSaving(p => ({ ...p, [batch.id]: false }))
    setEggDone(p => ({ ...p, [batch.id]: true }))
    // Refresh egg count
    const { data: eggData } = await supabase.from('egg_production').select('*').eq('production_date', date)
    setTodayEggCount((eggData ?? []).reduce((s: number, e: EggProduction) => s + e.total_eggs, 0))
  }

  // ─── Helpers ─────────────────────────────────────────────
  const getDivLabel = (divId: string | null) => {
    const d = DIVISIONS.find(d => d.id === divId)
    return d ? `${d.icon} ${d[lang]}` : ''
  }

  const getDaysUntil = (dateStr: string | null): number | null => {
    if (!dateStr) return null
    const diff = Math.ceil((new Date(dateStr + 'T00:00:00').getTime() - new Date(todayStr + 'T00:00:00').getTime()) / 86400000)
    return diff
  }

  const getScheduleBadge = (daysLeft: number | null) => {
    if (daysLeft === null) return null
    if (daysLeft < 0) return { text: l.overdue, bg: '#FEE2E2', color: '#DC2626', border: '#FECACA' }
    if (daysLeft === 0) return { text: l.dueToday, bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' }
    if (daysLeft <= 3) return { text: `${daysLeft} ${l.daysLeft}`, bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' }
    return { text: `${daysLeft} ${l.daysLeft}`, bg: '#F0FDF4', color: GREEN_DARK, border: '#BBF7D0' }
  }

  // Sort medicine by urgency
  const sortedMedicine = [...medicineItems].sort((a, b) => {
    const aDays = getDaysUntil(a.medicine_details?.next_due_date ?? null)
    const bDays = getDaysUntil(b.medicine_details?.next_due_date ?? null)
    if (aDays === null && bDays === null) return 0
    if (aDays === null) return 1
    if (bDays === null) return -1
    return aDays - bDays
  })

  return (
    <div>
      {/* ─── Header ─────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a2e1a', display: 'flex', alignItems: 'center', gap: 10 }}>
            📋 {l.dailyLog}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: GRAY }}>{l.subtitle}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => setDate(todayStr)}
            style={{
              padding: '8px 16px', borderRadius: 8, fontWeight: 600, fontSize: 13,
              border: date === todayStr ? `2px solid ${GREEN}` : '2px solid #d1d9d1',
              background: date === todayStr ? GREEN_LIGHT : '#fff',
              color: date === todayStr ? GREEN_DARK : GRAY,
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            {l.today}
          </button>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            max={todayStr}
            style={{ ...inputStyle, width: 'auto', fontWeight: 600 }}
          />
        </div>
      </div>

      {/* ─── Summary Bar ────────────────────────────────── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24,
      }}>
        <SummaryCard icon="🌾" count={todayFeedCount} label={l.feedLogged} color="#F97316" />
        <SummaryCard icon="💊" count={todayMedCount} label={l.medicineLogged} color="#8B5CF6" />
        <SummaryCard icon="🥚" count={todayEggCount} label={l.eggsCollected} color={GREEN} />
      </div>

      {/* ─── 1. Feed Consumption ────────────────────────── */}
      <div style={cardStyle}>
        <h2 style={sectionTitle}>{l.feedConsumption}</h2>
        <p style={sectionDesc}>{l.feedDesc}</p>

        {feedItems.length === 0 ? (
          <p style={{ color: '#9ca39c', fontSize: 13, fontStyle: 'italic' }}>{l.noFeedItems}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {feedItems.map(item => (
              <div key={item.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
                background: feedDone[item.id] ? '#F0FDF4' : '#fafcfa',
                borderRadius: 12, border: `1px solid ${feedDone[item.id] ? '#BBF7D0' : '#e8ede8'}`,
                flexWrap: 'wrap',
              }}>
                {/* Item name + division */}
                <div style={{ flex: '1 1 180px', minWidth: 140 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: '#1a2e1a' }}>{item.name}</div>
                  <div style={{ fontSize: 11, color: GRAY }}>
                    {getDivLabel(item.division_id)} · {item.unit}
                    {item.lastMovement && (
                      <span> · {l.lastUsed}: {item.lastMovement.quantity}{item.unit} ({item.lastMovement.movement_date})</span>
                    )}
                  </div>
                </div>

                {/* Quick qty input */}
                <input
                  type="number"
                  value={feedQty[item.id] || ''}
                  onChange={e => setFeedQty(p => ({ ...p, [item.id]: e.target.value }))}
                  placeholder={l.qty}
                  min="0.1"
                  step="0.1"
                  style={{ ...inputStyle, width: 80, textAlign: 'center' }}
                  disabled={feedSaving[item.id]}
                />
                <span style={{ fontSize: 12, color: GRAY, minWidth: 30 }}>{item.unit}</span>

                {/* Log button */}
                <button
                  onClick={() => logFeed(item)}
                  disabled={feedSaving[item.id] || !feedQty[item.id]}
                  style={{
                    ...logBtnStyle,
                    background: feedDone[item.id] ? GREEN_LIGHT : GREEN,
                    color: feedDone[item.id] ? GREEN_DARK : '#fff',
                    border: feedDone[item.id] ? `1px solid ${GREEN}` : 'none',
                    opacity: feedSaving[item.id] || !feedQty[item.id] ? 0.5 : 1,
                  }}
                >
                  {feedSaving[item.id] ? '...' : feedDone[item.id] ? l.logged : l.log}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── 2. Medicine & Vaccines ─────────────────────── */}
      <div style={cardStyle}>
        <h2 style={sectionTitle}>{l.medicineVaccine}</h2>
        <p style={sectionDesc}>{l.medDesc}</p>

        {sortedMedicine.length === 0 ? (
          <p style={{ color: '#9ca39c', fontSize: 13, fontStyle: 'italic' }}>{l.noMedicine}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sortedMedicine.map(item => {
              const detail = item.medicine_details
              const daysLeft = getDaysUntil(detail?.next_due_date ?? null)
              const badge = getScheduleBadge(daysLeft)
              const isUrgent = daysLeft !== null && daysLeft <= 0

              return (
                <div key={item.id} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 16px',
                  background: isUrgent ? '#FEF2F2' : medDone[item.id] ? '#F0FDF4' : '#fafcfa',
                  borderRadius: 12,
                  border: `1.5px solid ${isUrgent ? '#FECACA' : medDone[item.id] ? '#BBF7D0' : '#e8ede8'}`,
                  flexWrap: 'wrap',
                }}>
                  {/* Info */}
                  <div style={{ flex: '1 1 200px', minWidth: 160 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: '#1a2e1a' }}>{item.name}</span>
                      {badge && (
                        <span style={{
                          padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 700,
                          background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`,
                        }}>
                          {badge.text}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: GRAY, lineHeight: 1.5 }}>
                      {getDivLabel(item.division_id)}
                      {detail?.dosage_info && <span> · {l.dose}: {detail.dosage_info}</span>}
                      {detail?.next_due_date && <span> · {l.schedule}: {detail.next_due_date}</span>}
                      <br />
                      {l.lastUsed}: {item.lastMovement
                        ? `${item.lastMovement.quantity}${item.unit} (${item.lastMovement.movement_date})`
                        : l.never}
                    </div>
                  </div>

                  {/* Quick dose input */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      type="number"
                      value={medQty[item.id] || ''}
                      onChange={e => setMedQty(p => ({ ...p, [item.id]: e.target.value }))}
                      placeholder={l.qty}
                      min="0.1"
                      step="0.1"
                      style={{ ...inputStyle, width: 70, textAlign: 'center' }}
                      disabled={medSaving[item.id]}
                    />
                    <span style={{ fontSize: 12, color: GRAY }}>{item.unit}</span>
                    <button
                      onClick={() => logMedicine(item)}
                      disabled={medSaving[item.id] || !medQty[item.id]}
                      style={{
                        ...logBtnStyle,
                        background: isUrgent ? RED : medDone[item.id] ? GREEN_LIGHT : '#8B5CF6',
                        color: medDone[item.id] ? GREEN_DARK : '#fff',
                        border: medDone[item.id] ? `1px solid ${GREEN}` : 'none',
                        opacity: medSaving[item.id] || !medQty[item.id] ? 0.5 : 1,
                      }}
                    >
                      {medSaving[item.id] ? '...' : medDone[item.id] ? l.logged : `${l.log} ${l.dose}`}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ─── 3. Egg Collection ──────────────────────────── */}
      <div style={cardStyle}>
        <h2 style={sectionTitle}>{l.eggCollection}</h2>
        <p style={sectionDesc}>{l.eggDesc}</p>

        {batches.length === 0 ? (
          <p style={{ color: '#9ca39c', fontSize: 13, fontStyle: 'italic' }}>{l.noBatches}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {batches.map(batch => (
              <div key={batch.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
                background: eggDone[batch.id] ? '#F0FDF4' : '#fafcfa',
                borderRadius: 12, border: `1px solid ${eggDone[batch.id] ? '#BBF7D0' : '#e8ede8'}`,
                flexWrap: 'wrap',
              }}>
                {/* Batch info */}
                <div style={{ flex: '1 1 160px', minWidth: 130 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: '#1a2e1a' }}>🦆 {batch.name}</div>
                  <div style={{ fontSize: 11, color: GRAY }}>{batch.breed} · {batch.current_count} {l.ducks}</div>
                </div>

                {/* Total eggs */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <label style={{ fontSize: 11, color: GRAY, fontWeight: 600 }}>{l.totalEggs}</label>
                  <input
                    type="number"
                    value={eggTotal[batch.id] || ''}
                    onChange={e => setEggTotal(p => ({ ...p, [batch.id]: e.target.value }))}
                    placeholder="0"
                    min="0"
                    style={{ ...inputStyle, width: 65, textAlign: 'center' }}
                    disabled={eggSaving[batch.id]}
                  />
                </div>

                {/* Broken */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <label style={{ fontSize: 11, color: GRAY, fontWeight: 600 }}>{l.broken}</label>
                  <input
                    type="number"
                    value={eggBroken[batch.id] || ''}
                    onChange={e => setEggBroken(p => ({ ...p, [batch.id]: e.target.value }))}
                    placeholder="0"
                    min="0"
                    style={{ ...inputStyle, width: 55, textAlign: 'center' }}
                    disabled={eggSaving[batch.id]}
                  />
                </div>

                {/* Log */}
                <button
                  onClick={() => logEggs(batch)}
                  disabled={eggSaving[batch.id] || !eggTotal[batch.id]}
                  style={{
                    ...logBtnStyle,
                    background: eggDone[batch.id] ? GREEN_LIGHT : '#F97316',
                    color: eggDone[batch.id] ? GREEN_DARK : '#fff',
                    border: eggDone[batch.id] ? `1px solid ${GREEN}` : 'none',
                    opacity: eggSaving[batch.id] || !eggTotal[batch.id] ? 0.5 : 1,
                  }}
                >
                  {eggSaving[batch.id] ? '...' : eggDone[batch.id] ? l.logged : l.log}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Sub-components ────────────────────────────────────────
function SummaryCard({ icon, count, label, color }: { icon: string; count: number; label: string; color: string }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 12, padding: '14px 18px',
      border: '1px solid #e8ede8', display: 'flex', alignItems: 'center', gap: 12,
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10,
        background: `${color}15`, display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: 20,
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, color: '#1a2e1a' }}>{count}</div>
        <div style={{ fontSize: 11, color: '#6b7b6b', fontWeight: 500 }}>{label}</div>
      </div>
    </div>
  )
}
