'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { PLAN_LIMITS, PLAN_PRICES } from '@/lib/supabase'
import { DashboardClient } from './dashboard-client'
import type { Session } from '@supabase/supabase-js'

const DEMO_STATS = {
  plan: 'pro',
  limit: 250000,
  used: 187420,
  remaining: 62580,
  percentage: 75,
  periodStart: '2024-03-01',
  periodEnd: '2024-04-01',
  stripeCustomerId: 'cus_demo',
  orgName: 'Acme Corp',
  orgId: 'demo-org',
}

export default function DashboardPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [stats, setStats] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [userRole, setUserRole] = useState('member')
  const [isDemo, setIsDemo] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    // Demo mode: skip auth, use mock data
    if (params.get('demo') === 'true') {
      setIsDemo(true)
      setStats(DEMO_STATS)
      setIsAdmin(true)
      setUserRole('owner')
      setLoading(false)
      return
    }

    if (params.get('upgraded') === 'true') {
      window.history.replaceState({}, '', '/dashboard')
    }

    const supabase = createBrowserClient()

    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { window.location.href = '/auth/login'; return }

      setSession(session)

      // Check admin status
      const { data: userData } = await supabase.from('sk_users').select('is_admin').eq('id', session.user.id).single()
      setIsAdmin(userData?.is_admin || false)

      // Get user's org (usage is org-level now)
      const { data: membership } = await supabase
        .from('sk_organization_members')
        .select('role, sk_organizations(*)')
        .eq('user_id', session.user.id)
        .limit(1)
        .single()

      if (membership) {
        const org = membership.sk_organizations as unknown as Record<string, unknown>
        setUserRole(membership.role)
        setStats({
          plan: org.plan || 'free',
          limit: org.token_limit || PLAN_LIMITS.free,
          used: org.tokens_used || 0,
          remaining: ((org.token_limit as number) || PLAN_LIMITS.free) - ((org.tokens_used as number) || 0),
          percentage: org.token_limit ? Math.round(((org.tokens_used as number || 0) / (org.token_limit as number)) * 100) : 0,
          periodStart: org.period_start,
          periodEnd: org.period_end,
          stripeCustomerId: org.stripe_customer_id,
          orgName: org.name,
          orgId: org.id,
        })
      }

      setLoading(false)
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) window.location.href = '/auth/login'
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="glow-left" /><div className="glow-right" />
        <div className="text-muted-foreground font-mono text-sm relative z-10">Loading dashboard...</div>
      </div>
    )
  }

  if (!isDemo && !session) return null

  return (
    <DashboardClient
      email={isDemo ? 'owner@acme.com' : (session?.user.email || '')}
      stats={stats as Parameters<typeof DashboardClient>[0]['stats']}
      planLimits={PLAN_LIMITS}
      planPrices={PLAN_PRICES}
      proPriceId={process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID || 'price_1TJRmPAmq7VgNYHbSyVPfF2k'}
      unlimitedPriceId={process.env.NEXT_PUBLIC_STRIPE_UNLIMITED_PRICE_ID || 'price_1TJRmYAmq7VgNYHbVXn4XmZA'}
      isAdmin={isAdmin}
      userRole={userRole}
      isDemo={isDemo}
    />
  )
}
