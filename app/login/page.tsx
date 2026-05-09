'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard')
      router.refresh()
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f2818 0%, #1a3a2a 50%, #0f2818 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Noto Sans', 'Noto Sans Bengali', system-ui, sans-serif",
      }}
    >
      {/* Background pattern */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage:
            'radial-gradient(circle at 20% 50%, rgba(34,197,94,0.06) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(34,197,94,0.04) 0%, transparent 40%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          background: '#fff',
          borderRadius: 24,
          padding: '48px 44px',
          width: 420,
          boxShadow: '0 32px 80px rgba(0,0,0,0.3)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 36 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #4ade80, #22c55e)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              boxShadow: '0 4px 12px rgba(34,197,94,0.3)',
            }}
          >
            🌿
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: '#1a2e1a', letterSpacing: '-0.02em' }}>
              4N Agro Limited
            </div>
            <div style={{ fontSize: 12, color: '#9ca39c', marginTop: 1 }}>Farm Management System</div>
          </div>
        </div>

        <h2 style={{ fontSize: 22, fontWeight: 700, color: '#1a2e1a', marginBottom: 8 }}>Welcome back</h2>
        <p style={{ fontSize: 14, color: '#6b7b6b', marginBottom: 32 }}>Sign in to access your farm dashboard</p>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Email */}
          <div>
            <label
              style={{ fontSize: 13, fontWeight: 600, color: '#4a5a4a', display: 'block', marginBottom: 7 }}
            >
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: 10,
                border: '1.5px solid #d1d9d1',
                fontSize: 14,
                outline: 'none',
                background: '#fafcfa',
                color: '#1a2e1a',
                transition: 'border-color 0.15s',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#22C55E')}
              onBlur={(e) => (e.target.style.borderColor = '#d1d9d1')}
            />
          </div>

          {/* Password */}
          <div>
            <label
              style={{ fontSize: 13, fontWeight: 600, color: '#4a5a4a', display: 'block', marginBottom: 7 }}
            >
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: 10,
                border: '1.5px solid #d1d9d1',
                fontSize: 14,
                outline: 'none',
                background: '#fafcfa',
                color: '#1a2e1a',
                transition: 'border-color 0.15s',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#22C55E')}
              onBlur={(e) => (e.target.style.borderColor = '#d1d9d1')}
            />
          </div>

          {/* Error */}
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#991B1B',
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '12px 20px',
              borderRadius: 10,
              background: loading ? '#86efac' : 'linear-gradient(135deg, #22C55E, #16a34a)',
              color: '#fff',
              border: 'none',
              fontWeight: 700,
              fontSize: 15,
              cursor: loading ? 'not-allowed' : 'pointer',
              letterSpacing: '-0.01em',
              boxShadow: loading ? 'none' : '0 4px 12px rgba(34,197,94,0.3)',
              transition: 'all 0.15s',
            }}
          >
            {loading ? 'Signing in...' : 'Sign In →'}
          </button>
        </form>
      </div>
    </div>
  )
}
