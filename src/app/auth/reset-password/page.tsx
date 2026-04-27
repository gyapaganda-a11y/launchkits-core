'use client'

import { useState, useEffect } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'
import { Logo } from '@/components/logo'

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [mode, setMode] = useState<'request' | 'update'>('request')
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'updated' | 'error'>('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    // If URL has access_token hash, we're in update mode (callback from email)
    const hash = window.location.hash
    if (hash && hash.includes('access_token')) {
      setMode('update')
    }
  }, [])

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    const supabase = createBrowserClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    if (error) { setError(error.message); setStatus('error') }
    else setStatus('sent')
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    const supabase = createBrowserClient()
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) { setError(error.message); setStatus('error') }
    else setStatus('updated')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden p-4">
      <div className="glow-left" />
      <div className="glow-right" style={{ top: '30%' }} />

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <Logo size={32} />
            <span className="font-semibold text-lg text-foreground">ShipKit</span>
          </Link>
          <h1 className="text-2xl font-bold text-foreground mb-1">
            {mode === 'request' ? 'Reset Password' : 'Set New Password'}
          </h1>
        </div>

        {status === 'sent' && (
          <div className="glass-card rounded-2xl p-8 text-center">
            <div className="text-4xl mb-4">&#9993;</div>
            <h2 className="text-lg font-bold text-foreground mb-2">Check your email</h2>
            <p className="text-muted-foreground text-sm">We sent a password reset link to <span className="text-foreground">{email}</span></p>
          </div>
        )}

        {status === 'updated' && (
          <div className="glass-card rounded-2xl p-8 text-center">
            <div className="text-4xl mb-4">&#10003;</div>
            <h2 className="text-lg font-bold text-foreground mb-2">Password updated!</h2>
            <Link href="/auth/login"><Button className="mt-4 bg-indigo-500 hover:bg-indigo-600 text-white">Sign In</Button></Link>
          </div>
        )}

        {status !== 'sent' && status !== 'updated' && (
          <div className="glass-card rounded-2xl p-8">
            {mode === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Email</label>
                  <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required className="h-11 bg-background/50" />
                </div>
                {error && <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">{error}</p>}
                <Button type="submit" className="w-full h-11 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold" disabled={status === 'loading'}>
                  {status === 'loading' ? 'Sending...' : 'Send Reset Link'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">New Password</label>
                  <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" minLength={6} required className="h-11 bg-background/50" />
                </div>
                {error && <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">{error}</p>}
                <Button type="submit" className="w-full h-11 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold" disabled={status === 'loading'}>
                  {status === 'loading' ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            )}
          </div>
        )}

        <p className="text-center text-sm text-muted-foreground mt-6">
          <Link href="/auth/login" className="text-indigo-400 hover:text-indigo-300 font-medium">Back to Sign In</Link>
        </p>
      </div>
    </div>
  )
}
