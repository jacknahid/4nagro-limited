'use client'

import { useRouter, usePathname } from 'next/navigation'
import { LayoutDashboard, ClipboardList, Receipt, Package, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { translations } from '@/lib/translations'
import { divisionsMeta, divisionNames } from '@/lib/utils'
import LanguageToggle from './LanguageToggle'
import type { Language } from '@/lib/translations'

interface SidebarProps {
  lang: Language
  onLangToggle: () => void
}

export default function Sidebar({ lang, onLangToggle }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const l = translations[lang]
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const isDashboard = pathname === '/dashboard'
  const isDailyLog = pathname === '/daily-log'
  const isTransactions = pathname === '/transactions'
  const isInventory = pathname === '/inventory'
  const activeDivision = pathname.startsWith('/division/')
    ? pathname.split('/division/')[1]
    : null

  return (
    <div
      style={{
        width: 260,
        background: 'linear-gradient(180deg, #1a3a2a 0%, #0f2818 100%)',
        color: '#fff',
        position: 'fixed',
        top: 0,
        left: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 50,
        fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
      }}
    >
      {/* Logo */}
      <div style={{ padding: '28px 24px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #4ade80, #22c55e)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              boxShadow: '0 4px 8px rgba(34,197,94,0.25)',
            }}
          >
            🌿
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {l.appName}
            </div>
            <div style={{ fontSize: 11, opacity: 0.55, marginTop: 2 }}>{l.subtitle}</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '0 12px', overflowY: 'auto' }}>
        {/* Dashboard */}
        <NavButton
          icon={<LayoutDashboard size={17} />}
          label={l.dashboard}
          active={isDashboard}
          onClick={() => router.push('/dashboard')}
        />

        {/* Daily Log — prominent */}
        <NavButton
          icon={<ClipboardList size={17} />}
          label={lang === 'en' ? 'Daily Log' : 'দৈনিক লগ'}
          active={isDailyLog}
          onClick={() => router.push('/daily-log')}
          highlight
        />

        {/* Transactions */}
        <NavButton
          icon={<Receipt size={17} />}
          label={l.transactions}
          active={isTransactions}
          onClick={() => router.push('/transactions')}
        />

        {/* Inventory */}
        <NavButton
          icon={<Package size={17} />}
          label={l.inventory}
          active={isInventory}
          onClick={() => router.push('/inventory')}
        />

        {/* Divisions header */}
        <div
          style={{
            padding: '18px 14px 8px',
            fontSize: 10,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            opacity: 0.4,
            fontWeight: 700,
          }}
        >
          {l.divisions}
        </div>

        {/* Division items */}
        {divisionsMeta.map((div) => (
          <NavButton
            key={div.id}
            icon={<span style={{ fontSize: 16 }}>{div.icon}</span>}
            label={divisionNames[lang][div.id as keyof typeof divisionNames.en]}
            active={activeDivision === div.id}
            onClick={() => router.push(`/division/${div.id}`)}
          />
        ))}
      </nav>

      {/* Sign out */}
      <div style={{ padding: '8px 12px 0' }}>
        <button
          onClick={handleSignOut}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 10,
            border: 'none',
            background: 'transparent',
            color: 'rgba(255,255,255,0.45)',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 500,
            fontFamily: 'inherit',
            transition: 'all 0.15s',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = 'rgba(255,255,255,0.08)'
            e.currentTarget.style.color = 'rgba(255,255,255,0.7)'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.color = 'rgba(255,255,255,0.45)'
          }}
        >
          <LogOut size={15} />
          {l.signOut}
        </button>
      </div>

      {/* Language toggle */}
      <LanguageToggle lang={lang} onToggle={onLangToggle} />
    </div>
  )
}

// Nav button sub-component
function NavButton({
  icon,
  label,
  active,
  onClick,
  highlight,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
  highlight?: boolean
}) {
  const highlightBg = highlight && !active ? 'rgba(34,197,94,0.12)' : undefined
  const highlightColor = highlight && !active ? 'rgba(134,239,172,0.9)' : undefined

  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 14px',
        borderRadius: 10,
        border: 'none',
        background: active ? 'rgba(255,255,255,0.12)' : highlightBg ?? 'transparent',
        color: active ? '#fff' : highlightColor ?? 'rgba(255,255,255,0.6)',
        cursor: 'pointer',
        fontSize: 13.5,
        fontWeight: active || highlight ? 600 : 400,
        marginBottom: 2,
        transition: 'all 0.15s',
        textAlign: 'left',
        fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
      }}
      onMouseOver={(e) => {
        if (!active) {
          e.currentTarget.style.background = highlight ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.07)'
          e.currentTarget.style.color = 'rgba(255,255,255,0.85)'
        }
      }}
      onMouseOut={(e) => {
        if (!active) {
          e.currentTarget.style.background = highlightBg ?? 'transparent'
          e.currentTarget.style.color = highlightColor ?? 'rgba(255,255,255,0.6)'
        }
      }}
    >
      {icon}
      {label}
    </button>
  )
}
