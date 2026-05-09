'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AppShell from '@/components/AppShell'
import DivisionDetail from '@/components/DivisionDetail'
import { divisionsMeta } from '@/lib/utils'
import type { Language } from '@/lib/translations'

export default function DivisionPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params?.slug as string
  const [lang, setLang] = useState<Language>('en')
  const supabase = createClient()

  useEffect(() => {
    // Auth check
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push('/login')
    })

    // Language sync
    const saved = localStorage.getItem('4n-lang') as Language | null
    if (saved === 'bn' || saved === 'en') setLang(saved)

    const handler = (e: Event) => setLang((e as CustomEvent<Language>).detail)
    window.addEventListener('langChange', handler)
    return () => window.removeEventListener('langChange', handler)
  }, [])

  // Validate division slug
  const validDivision = divisionsMeta.find(d => d.id === slug)
  if (!validDivision) {
    return (
      <AppShell>
        <div style={{ padding: 40, textAlign: 'center', color: '#9ca39c', fontSize: 16 }}>
          Division &quot;{slug}&quot; not found.
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <DivisionDetail divisionId={slug} lang={lang} />
    </AppShell>
  )
}
