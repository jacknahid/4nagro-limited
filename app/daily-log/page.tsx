'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AppShell from '@/components/AppShell'
import DailyLogModule from '@/components/daily-log/DailyLogModule'
import type { Language } from '@/lib/translations'

export default function DailyLogPage() {
  const [lang, setLang] = useState<Language>('en')
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push('/login')
    })
    const saved = localStorage.getItem('4n-lang') as Language | null
    if (saved === 'bn' || saved === 'en') setLang(saved)
    const handler = (e: Event) => setLang((e as CustomEvent<Language>).detail)
    window.addEventListener('langChange', handler)
    return () => window.removeEventListener('langChange', handler)
  }, [])

  return (
    <AppShell>
      <DailyLogModule lang={lang} />
    </AppShell>
  )
}
