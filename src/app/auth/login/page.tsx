'use client'

import { useState } from 'react'
import { createBrowserClient, isSupabaseConfigured } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Logo } from '@/components/logo'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const supabase = createBrowserClient()
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { setError(error.message); setLoading(false) }
      else {
        const params = new URLSearchParams(window.location.search)
        const redirect = params.get('redirect') || '/dashboard'
        window.location.href = redirect
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication is not configured yet.')
      setLoading(false)
    }
  }

  async function handleGoogleLogin() {
    try {
      const supabase = createBrowserClient()
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      })
    } catch { setError('Authentication is not configured yet.') }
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
          <h1 className="text-2xl font-bold text-foreground mb-1">Welcome back</h1>
          <p className="text-muted-foreground text-sm">Sign in to your account</p>
        </div>

        <div className="glass-card rounded-2xl p-8">
          {!isSupabaseConfigured() ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-4">&#128274;</div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Template Preview</h3>
              <p className="text-sm text-muted-foreground mb-4">This is a demo of the auth system. Connect your Supabase project to enable real authentication.</p>
              <div className="space-y-3 text-left">
                <div className="rounded-lg bg-muted/50 p-3">
                  <div className="text-xs font-mono text-muted-foreground">Email/password login</div>
                  <div className="text-xs text-emerald-400 mt-1">Included</div>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <div className="text-xs font-mono text-muted-foreground">Google OAuth</div>
                  <div className="text-xs text-emerald-400 mt-1">Included</div>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <div className="text-xs font-mono text-muted-foreground">Password reset flow</div>
                  <div className="text-xs text-emerald-400 mt-1">Included</div>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <div className="text-xs font-mono text-muted-foreground">Session management + middleware</div>
                  <div className="text-xs text-emerald-400 mt-1">Included</div>
                </div>
              </div>
              <Link href="/dashboard?demo=true">
                <Button className="w-full h-11 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold mt-6">View Dashboard Demo</Button>
              </Link>
            </div>
          ) : (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Email</label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required className="h-11 bg-background/50" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Password</label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required className="h-11 bg-background/50" />
                </div>
                {error && <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">{error}</p>}
                <Button type="submit" className="w-full h-11 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border/50" /></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-3 text-muted-foreground">or</span></div>
              </div>
              <Button variant="outline" className="w-full h-11 border-border/50 text-muted-foreground hover:text-foreground" onClick={handleGoogleLogin}>
                <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                Continue with Google
              </Button>
            </>
          )}
        </div>

        <div className="text-center text-sm text-muted-foreground mt-6 space-y-2">
          <p>Don&apos;t have an account?{' '}
            <Link href="/auth/signup" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign up</Link>
          </p>
          <p><Link href="/auth/reset-password" className="text-muted-foreground hover:text-foreground">Forgot password?</Link></p>
        </div>
      </div>
    </div>
  )
}
