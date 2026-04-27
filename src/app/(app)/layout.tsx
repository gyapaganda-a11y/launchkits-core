'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { Sidebar } from '@/components/shell/sidebar'
import type { Session } from '@supabase/supabase-js'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [plan, setPlan] = useState('free')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('demo') === 'true') {
      setIsAdmin(true)
      setPlan('pro')
      setReady(true)
      return
    }

    const supabase = createBrowserClient()

    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { window.location.href = '/auth/login'; return }
      setSession(session)

      const { data: userData } = await supabase
        .from('sk_users')
        .select('is_admin')
        .eq('id', session.user.id)
        .single()
      setIsAdmin(userData?.is_admin || false)

      const { data: membership } = await supabase
        .from('sk_organization_members')
        .select('sk_organizations(plan)')
        .eq('user_id', session.user.id)
        .limit(1)
        .single()

      if (membership) {
        const org = membership.sk_organizations as unknown as { plan: string }
        setPlan(org.plan || 'free')
      }

      setReady(true)
    }

    init()
  }, [])

  const handleSignOut = async () => {
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    window.location.href = '/auth/login'
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground font-mono text-sm">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        email={session?.user.email || (ready && !session ? 'owner@acme.com' : undefined)}
        plan={plan}
        isAdmin={isAdmin}
        onSignOut={handleSignOut}
      />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
