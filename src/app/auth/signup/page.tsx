'use client'

import { useState } from 'react'
import { createBrowserClient, isSupabaseConfigured } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'
import { Logo } from '@/components/logo'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createBrowserClient()
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) { setError(error.message); setLoading(false) }
    else {
      setSuccess(true)
      // Preserve redirect param through to login
      const params = new URLSearchParams(window.location.search)
      const redirect = params.get('redirect')
      setTimeout(() => { window.location.href = '/auth/login' + (redirect ? `?redirect=${encodeURIComponent(redirect)}` : '') }, 2000)
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden p-4">
        <div className="glow-left" />
        <div className="glow-right" style={{ top: '30%' }} />
        <div className="relative z-10 text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-6">
            <span className="text-3xl">&#10003;</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Check your email</h1>
          <p className="text-muted-foreground mb-6">We sent a confirmation link to <span className="text-foreground font-medium">{email}</span></p>
          <Link href="/auth/login"><Button variant="outline" className="border-border/50">Back to Sign In</Button></Link>
        </div>
      </div>
    )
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
          <h1 className="text-2xl font-bold text-foreground mb-1">Create your account</h1>
          <p className="text-muted-foreground text-sm">Start with 10,000 free tokens</p>
        </div>

        <div className="glass-card rounded-2xl p-8">
          {!isSupabaseConfigured() ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-4">&#9889;</div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Template Preview</h3>
              <p className="text-sm text-muted-foreground mb-4">This is a demo of the signup flow. Connect your Supabase project to enable real registration.</p>
              <Link href="/dashboard?demo=true">
                <Button className="w-full h-11 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold">View Dashboard Demo</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Email</label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required className="h-11 bg-background/50" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Password</label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" minLength={6} required className="h-11 bg-background/50" />
              </div>
              {error && <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">{error}</p>}
              <Button type="submit" className="w-full h-11 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
