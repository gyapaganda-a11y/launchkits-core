'use client'

import { useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { AnalyticsDashboard } from '@/components/analytics'
import { Logo } from '@/components/logo'
import { DemoBanner } from '@/components/demo-banner'
import { useToast } from '@/components/toast'

interface Stats {
  plan: string
  limit: number
  used: number
  remaining: number
  percentage: number
  periodStart: string
  periodEnd: string
  stripeCustomerId: string | null
  orgName?: string
  orgId?: string
}

export function DashboardClient({
  email,
  stats,
  planPrices,
  proPriceId,
  unlimitedPriceId,
  isAdmin = false,
  userRole = 'member',
  isDemo = false,
}: {
  email: string
  stats: Stats | null
  planLimits: Record<string, number>
  planPrices: Record<string, number>
  proPriceId: string
  unlimitedPriceId: string
  isAdmin?: boolean
  userRole?: string
  isDemo?: boolean
}) {
  const [usageUsed] = useState(stats?.used || 0)
  const router = useRouter()
  const { toast } = useToast()

  async function getToken() {
    const supabase = createBrowserClient()
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token || ''
  }

  async function handleUpgrade(priceId: string) {
    if (isDemo) { toast('Demo mode — sign up to access billing', 'info'); return }
    if (!priceId) { alert('Price ID not configured.'); return }
    const token = await getToken()
    const res = await fetch('/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ priceId }),
    })
    const data = await res.json()
    if (data.error) { alert('Checkout error: ' + data.error); return }
    if (data.url) window.location.href = data.url
  }

  async function handleManageBilling() {
    if (isDemo) { toast('Demo mode — sign up to access billing', 'info'); return }
    const token = await getToken()
    const res = await fetch('/api/stripe/portal', { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } })
    const data = await res.json()
    if (data.url) window.location.href = data.url
  }

  async function handleSignOut() {
    if (isDemo) { router.push('/demo'); return }
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const plan = stats?.plan || 'free'
  const limit = stats?.limit || 10000
  const percentage = limit === Infinity ? 0 : Math.min(100, Math.round((usageUsed / limit) * 100))
  const isOwner = userRole === 'owner'

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {isDemo && <DemoBanner />}
      <div className="glow-left" />
      <div className="glow-right" style={{ top: '60%' }} />

      {/* Nav */}
      <nav className={`relative z-10 border-b border-border/50 bg-card/50 backdrop-blur-sm ${isDemo ? 'mt-10' : ''}`}>
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <Logo size={28} />
            <span className="font-bold text-foreground">ShipKit</span>
          </a>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden md:inline">{email}</span>
            <Badge variant={plan === 'free' ? 'secondary' : plan === 'pro' ? 'default' : 'destructive'}>
              {plan.toUpperCase()}
            </Badge>
            <a href={isDemo ? '/settings?demo=true' : '/settings'}><Button variant="ghost" size="sm" className="text-muted-foreground text-xs">Settings</Button></a>
            {isAdmin && <a href={isDemo ? '/admin?demo=true' : '/admin'}><Button variant="ghost" size="sm" className="text-red-400 text-xs">Admin</Button></a>}
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-xs">{isDemo ? 'Exit Demo' : 'Sign Out'}</Button>
          </div>
        </div>
      </nav>

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-1">
            {stats?.orgName || 'Dashboard'}
          </h1>
          <p className="text-muted-foreground">
            {isOwner ? 'Manage your workspace, team, and billing.' : 'Your workspace overview.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Usage Card */}
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Usage This Period</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Credits used</span>
                  <span className="font-mono font-medium text-foreground">
                    {usageUsed.toLocaleString()} / {limit === Infinity ? '∞' : limit.toLocaleString()}
                  </span>
                </div>
                {limit !== Infinity && <Progress value={percentage} className="h-2" />}
                {limit === Infinity && <div className="text-xs text-muted-foreground">Unlimited plan</div>}
              </div>
              {stats?.periodEnd && (
                <p className="text-xs text-muted-foreground">Resets {new Date(stats.periodEnd).toLocaleDateString()}</p>
              )}
            </CardContent>
          </Card>

          {/* Plan Card */}
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant={plan === 'free' ? 'secondary' : 'default'} className="text-sm">
                  {plan.toUpperCase()}
                </Badge>
                <span className="text-2xl font-bold text-foreground">
                  ${planPrices[plan as keyof typeof planPrices] || 0}
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </span>
              </div>

              {isOwner && plan !== 'unlimited' && (
                <>
                  <Separator className="border-border/50" />
                  <div className="space-y-2">
                    {plan === 'free' && (
                      <>
                        <Button className="w-full bg-indigo-500 hover:bg-indigo-600 text-white" size="sm" onClick={() => handleUpgrade(proPriceId)}>
                          Upgrade to Pro — $29/mo
                        </Button>
                        <Button variant="outline" className="w-full border-border/50" size="sm" onClick={() => handleUpgrade(unlimitedPriceId)}>
                          Go Unlimited — $99/mo
                        </Button>
                      </>
                    )}
                    {plan === 'pro' && (
                      <Button className="w-full bg-indigo-500 hover:bg-indigo-600 text-white" size="sm" onClick={() => handleUpgrade(unlimitedPriceId)}>
                        Upgrade to Unlimited — $99/mo
                      </Button>
                    )}
                  </div>
                </>
              )}

              {stats?.stripeCustomerId && isOwner && (
                <Button variant="link" className="w-full text-sm text-muted-foreground" onClick={handleManageBilling}>
                  Manage Billing →
                </Button>
              )}

              {!isOwner && plan !== 'free' && (
                <p className="text-xs text-muted-foreground">Plan managed by your organization owner.</p>
              )}
            </CardContent>
          </Card>

          {/* Quick Links */}
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Links</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <a href={isDemo ? '/settings?demo=true' : '/settings'} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                <span className="text-sm text-foreground">Team & Settings</span>
                <span className="text-muted-foreground text-xs">→</span>
              </a>
              <a href={isDemo ? '/settings?demo=true' : '/settings'} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                <span className="text-sm text-foreground">Invite Members</span>
                <span className="text-muted-foreground text-xs">→</span>
              </a>
              {isAdmin && (
                <a href={isDemo ? '/admin?demo=true' : '/admin'} className="flex items-center justify-between p-3 rounded-lg bg-red-500/5 hover:bg-red-500/10 transition-colors">
                  <span className="text-sm text-red-400">Admin Panel</span>
                  <span className="text-red-400 text-xs">→</span>
                </a>
              )}
              <a href="/" className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                <span className="text-sm text-foreground">API Documentation</span>
                <span className="text-muted-foreground text-xs">→</span>
              </a>
            </CardContent>
          </Card>
        </div>

        {/* Getting Started */}
        <div className="mt-8">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-base">Getting Started</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-white/5">
                  <div className="text-2xl mb-2">1</div>
                  <h3 className="font-semibold text-foreground text-sm mb-1">Set up your workspace</h3>
                  <p className="text-xs text-muted-foreground">Configure your organization name and invite your team from Settings.</p>
                </div>
                <div className="p-4 rounded-lg bg-white/5">
                  <div className="text-2xl mb-2">2</div>
                  <h3 className="font-semibold text-foreground text-sm mb-1">Connect your services</h3>
                  <p className="text-xs text-muted-foreground">Integrate with your existing tools using the API. Generate keys from Settings.</p>
                </div>
                <div className="p-4 rounded-lg bg-white/5">
                  <div className="text-2xl mb-2">3</div>
                  <h3 className="font-semibold text-foreground text-sm mb-1">Scale with your team</h3>
                  <p className="text-xs text-muted-foreground">Usage is pooled across your organization. Upgrade when you need more.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analytics */}
        <div className="mt-12">
          <h2 className="text-xl font-bold text-foreground mb-6">Analytics</h2>
          <AnalyticsDashboard />
        </div>
      </div>
    </div>
  )
}
