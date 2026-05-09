'use client'

import { Globe } from 'lucide-react'
import type { Language } from '@/lib/translations'

interface LanguageToggleProps {
  lang: Language
  onToggle: () => void
}

export default function LanguageToggle({ lang, onToggle }: LanguageToggleProps) {
  return (
    <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
      <button
        onClick={onToggle}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '9px 14px',
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.15)',
          background: 'rgba(255,255,255,0.05)',
          color: 'rgba(255,255,255,0.8)',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 500,
          fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
          transition: 'all 0.15s',
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.background = 'rgba(255,255,255,0.1)'
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)'
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'
        }}
      >
        <Globe size={15} />
        {lang === 'en' ? 'বাংলা' : 'English'}
      </button>
    </div>
  )
}
