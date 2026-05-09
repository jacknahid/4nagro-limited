'use client'

import { useState, useEffect } from 'react'
import Sidebar from './Sidebar'
import type { Language } from '@/lib/translations'

interface AppShellProps {
  children: React.ReactNode
}

export default function AppShell({ children }: AppShellProps) {
  const [lang, setLang] = useState<Language>('en')

  useEffect(() => {
    const saved = localStorage.getItem('4n-lang') as Language | null
    if (saved === 'bn' || saved === 'en') setLang(saved)
  }, [])

  const toggleLang = () => {
    const next: Language = lang === 'en' ? 'bn' : 'en'
    setLang(next)
    localStorage.setItem('4n-lang', next)
    // Dispatch event so child pages can react
    window.dispatchEvent(new CustomEvent('langChange', { detail: next }))
  }

  return (
    <div
      style={{
        fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
        background: '#F8FAF5',
        minHeight: '100vh',
        color: '#1a2e1a',
      }}
    >
      <Sidebar lang={lang} onLangToggle={toggleLang} />
      <main
        style={{
          marginLeft: 260,
          padding: '28px 36px',
          minHeight: '100vh',
        }}
      >
        {children}
      </main>
    </div>
  )
}
