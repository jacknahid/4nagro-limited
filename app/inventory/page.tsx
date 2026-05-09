'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AppShell from '@/components/AppShell'
import InventoryModule from '@/components/inventory/InventoryModule'
import type { Language } from '@/lib/translations'

export default function InventoryPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Language>('en')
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
      <InventoryModule lang={lang} />
    </AppShell>
  )
}
