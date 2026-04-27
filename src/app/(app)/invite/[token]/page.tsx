'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createBrowserClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'

export default function AcceptInvitePage() {
  const { token } = useParams()
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'ready' | 'accepted' | 'error'>('loading')
  const [orgName, setOrgName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function checkInvite() {
      const supabase = createBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        // Not logged in — redirect to signup then back here
        window.location.href = `/auth/signup?redirect=/invite/${token}`
        return
      }

      // Check the invitation
      const { data: invite } = await supabase
        .from('sk_invitations')
        .select('*, sk_organizations(name)')
        .eq('token', token as string)
        .eq('accepted', false)
        .gt('expires_at', new Date().toISOString())
        .single()

      if (!invite) {
        setError('This invitation is invalid or has expired.')
        setStatus('error')
        return
      }

      const org = invite.sk_organizations as unknown as { name: string }
      setOrgName(org?.name || 'Unknown Organization')
      setStatus('ready')
    }

    checkInvite()
  }, [token])

  async function handleAccept() {
    setStatus('loading')
    try {
      const supabase = createBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Not logged in')

      // Call accept via server
      const res = await fetch('/api/org/invite/accept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ token }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setStatus('accepted')
      setTimeout(() => router.push('/dashboard'), 2000)
    } catch (e) {
      setError((e as Error).message)
      setStatus('error')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden p-4">
      <div className="glow-left" />
      <div className="glow-right" />
      <div className="relative z-10 text-center max-w-md">
        {status === 'loading' && <p className="text-muted-foreground">Loading invitation...</p>}

        {status === 'ready' && (
          <div className="glass-card rounded-2xl p-8">
            <h1 className="text-2xl font-bold text-foreground mb-2">You&apos;re invited!</h1>
            <p className="text-muted-foreground mb-6">Join <span className="text-foreground font-semibold">{orgName}</span></p>
            <Button onClick={handleAccept} className="w-full bg-indigo-500 hover:bg-indigo-600 text-white h-11">
              Accept Invitation
            </Button>
          </div>
        )}

        {status === 'accepted' && (
          <div className="glass-card rounded-2xl p-8">
            <div className="text-4xl mb-4">&#10003;</div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Welcome!</h1>
            <p className="text-muted-foreground">You&apos;ve joined {orgName}. Redirecting to dashboard...</p>
          </div>
        )}

        {status === 'error' && (
          <div className="glass-card rounded-2xl p-8">
            <h1 className="text-2xl font-bold text-foreground mb-2">Invitation Error</h1>
            <p className="text-red-400 mb-4">{error}</p>
            <Button variant="outline" onClick={() => router.push('/dashboard')}>Go to Dashboard</Button>
          </div>
        )}
      </div>
    </div>
  )
}
