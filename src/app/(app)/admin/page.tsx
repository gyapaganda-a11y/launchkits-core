'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { DemoBanner } from '@/components/demo-banner'
import { useToast } from '@/components/toast'

type AdminUser = {
  id: string; email: string; full_name: string; is_admin: boolean; last_active: string; created_at: string;
  sk_organization_members?: { org_id: string; role: string; sk_organizations: { name: string; plan: string; tokens_used: number } }[];
}

const DEMO_USERS: AdminUser[] = [
  { id: 'u-1', email: 'owner@acme.com', full_name: 'Sarah Chen', is_admin: true, last_active: '2024-03-28T14:00:00Z', created_at: '2024-01-15T00:00:00Z', sk_organization_members: [{ org_id: 'org-1', role: 'owner', sk_organizations: { name: 'Acme Corp', plan: 'pro', tokens_used: 187420 } }] },
  { id: 'u-2', email: 'dev@acme.com', full_name: 'Marcus Johnson', is_admin: false, last_active: '2024-03-27T09:30:00Z', created_at: '2024-02-01T00:00:00Z', sk_organization_members: [{ org_id: 'org-1', role: 'admin', sk_organizations: { name: 'Acme Corp', plan: 'pro', tokens_used: 187420 } }] },
  { id: 'u-3', email: 'intern@acme.com', full_name: 'Alex Rivera', is_admin: false, last_active: '2024-03-26T16:45:00Z', created_at: '2024-03-10T00:00:00Z', sk_organization_members: [{ org_id: 'org-1', role: 'member', sk_organizations: { name: 'Acme Corp', plan: 'pro', tokens_used: 187420 } }] },
  { id: 'u-4', email: 'jane@startup.io', full_name: 'Jane Park', is_admin: false, last_active: '2024-03-28T10:00:00Z', created_at: '2024-02-20T00:00:00Z', sk_organization_members: [{ org_id: 'org-2', role: 'owner', sk_organizations: { name: 'Startup Labs', plan: 'unlimited', tokens_used: 412850 } }] },
  { id: 'u-5', email: 'mike@freelance.dev', full_name: 'Mike Torres', is_admin: false, last_active: '2024-03-25T18:00:00Z', created_at: '2024-03-01T00:00:00Z', sk_organization_members: [{ org_id: 'org-3', role: 'owner', sk_organizations: { name: 'Freelance Dev', plan: 'free', tokens_used: 4200 } }] },
]

const DEMO_ORGS: Record<string, unknown>[] = [
  { id: 'org-1', name: 'Acme Corp', plan: 'pro', tokens_used: 187420, token_limit: 250000, created_at: '2024-01-15T00:00:00Z', users: { email: 'owner@acme.com' }, sk_organization_members: [{ count: 3 }] },
  { id: 'org-2', name: 'Startup Labs', plan: 'unlimited', tokens_used: 412850, token_limit: Infinity, created_at: '2024-02-20T00:00:00Z', users: { email: 'jane@startup.io' }, sk_organization_members: [{ count: 1 }] },
  { id: 'org-3', name: 'Freelance Dev', plan: 'free', tokens_used: 4200, token_limit: 10000, created_at: '2024-03-01T00:00:00Z', users: { email: 'mike@freelance.dev' }, sk_organization_members: [{ count: 1 }] },
]

const DEMO_ACTIONS: Record<string, unknown>[] = [
  { id: 'a-1', action_type: 'set_plan', users: { email: 'owner@acme.com' }, created_at: '2024-03-28T10:00:00Z' },
  { id: 'a-2', action_type: 'reset_usage', users: { email: 'owner@acme.com' }, created_at: '2024-03-27T14:30:00Z' },
  { id: 'a-3', action_type: 'add_credits', users: { email: 'owner@acme.com' }, created_at: '2024-03-25T09:15:00Z' },
]

export default function AdminPage() {
  const [tab, setTab] = useState<'users' | 'orgs' | 'webhooks' | 'system'>('users')
  const [webhookFailures, setWebhookFailures] = useState<Record<string, unknown>[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [orgs, setOrgs] = useState<Record<string, unknown>[]>([])
  const [actions, setActions] = useState<Record<string, unknown>[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [token, setToken] = useState('')
  const [isDemo, setIsDemo] = useState(false)
  const { toast } = useToast()
  const [impersonating, setImpersonating] = useState<AdminUser | null>(null)

  function startImpersonation(user: AdminUser) {
    setImpersonating(user)
    sessionStorage.setItem('sk_impersonating', JSON.stringify({ id: user.id, email: user.email, name: user.full_name }))
    toast(`Impersonating ${user.email}. View their dashboard as they see it.`)
  }

  function stopImpersonation() {
    setImpersonating(null)
    sessionStorage.removeItem('sk_impersonating')
    toast('Impersonation ended.')
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    // Demo mode: skip auth, use mock data
    if (params.get('demo') === 'true') {
      setIsDemo(true)
      setAuthorized(true)
      setUsers(DEMO_USERS)
      setOrgs(DEMO_ORGS)
      setActions(DEMO_ACTIONS)
      setLoading(false)
      return
    }

    async function init() {
      const supabase = createBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { window.location.href = '/auth/login'; return }

      setToken(session.access_token)

      // Check admin status
      const { data: user } = await supabase.from('sk_users').select('is_admin').eq('id', session.user.id).single()
      if (!user?.is_admin) { window.location.href = '/dashboard'; return }

      setAuthorized(true)
      loadUsers(session.access_token)
    }
    init()
  }, [])

  async function loadUsers(t?: string) {
    if (isDemo) return
    const authToken = t || token
    setLoading(true)
    const res = await fetch(`/api/admin/users?search=${encodeURIComponent(search)}`, {
      headers: { 'Authorization': `Bearer ${authToken}` },
    })
    const data = await res.json()
    setUsers(data.users || [])
    setLoading(false)
  }

  async function loadOrgs() {
    if (isDemo) return
    const res = await fetch('/api/admin/orgs', { headers: { 'Authorization': `Bearer ${token}` } })
    const data = await res.json()
    setOrgs(data.organizations || [])
  }

  async function loadActions() {
    if (isDemo) return
    const res = await fetch('/api/admin/actions', { headers: { 'Authorization': `Bearer ${token}` } })
    const data = await res.json()
    setActions(data.actions || [])
  }

  async function loadWebhookFailures() {
    if (isDemo) return
    const supabase = createBrowserClient()
    const { data } = await supabase
      .from('sk_webhook_failures')
      .select('*')
      .order('failed_at', { ascending: false })
      .limit(50)
    setWebhookFailures(data || [])
  }

  async function adminAction(userId: string, action: string, value?: unknown) {
    if (isDemo) { toast('Demo mode — sign up to perform admin actions', 'info'); return }
    if (!confirm(`Confirm: ${action} for user ${userId.slice(0, 8)}...?`)) return
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ userId, action, value }),
    })
    loadUsers()
  }

  if (!authorized) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground">Checking access...</p></div>
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {isDemo && <DemoBanner />}
      {impersonating && (
        <div className="bg-amber-500 text-amber-950 text-center py-2 px-4 text-sm font-semibold sticky top-0 z-50 flex items-center justify-center gap-3">
          <span>&#128065; Impersonating {impersonating.email}</span>
          <a href={`/dashboard${isDemo ? '?demo=true' : ''}`} className="underline">View their dashboard</a>
          <button onClick={stopImpersonation} className="bg-amber-950/20 hover:bg-amber-950/30 px-3 py-0.5 rounded text-xs font-bold transition-colors">Exit</button>
        </div>
      )}
      <div className="glow-left" />
      <div className="glow-right" style={{ top: '60%' }} />

      <nav className={`relative z-10 border-b border-border/50 ${isDemo ? 'mt-10' : ''}`}>
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-center relative">
          <a href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <Logo size={28} />
            <span className="font-semibold text-foreground">ShipKit</span>
            <span className="text-xs text-red-400 font-mono ml-1">ADMIN</span>
          </a>
          <Link href={isDemo ? '/dashboard?demo=true' : '/dashboard'} className="absolute right-6"><Button variant="ghost" size="sm" className="text-muted-foreground">Back to Dashboard</Button></Link>
        </div>
      </nav>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          {(['users', 'orgs', 'webhooks', 'system'] as const).map(t => (
            <Button key={t} variant={tab === t ? 'default' : 'ghost'} size="sm" onClick={() => { setTab(t); if (t === 'orgs') loadOrgs(); if (t === 'system') { loadActions(); loadOrgs(); } if (t === 'webhooks') loadWebhookFailures(); }}
              className={tab === t ? 'bg-indigo-500 hover:bg-indigo-600 text-white' : 'text-muted-foreground'}>
              {t === 'users' ? 'Users' : t === 'orgs' ? 'Organizations' : t === 'webhooks' ? 'Webhooks' : 'System'}
            </Button>
          ))}
        </div>

        {/* Users Tab */}
        {tab === 'users' && (
          <div>
            <div className="flex gap-3 mb-6">
              <Input placeholder="Search by email..." value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && loadUsers()} className="max-w-xs bg-card" />
              <Button onClick={() => loadUsers()} variant="outline">Search</Button>
            </div>

            <div className="glass-card rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Email</th>
                    <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Org / Plan</th>
                    <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Usage</th>
                    <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Joined</th>
                    <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
                  ) : users.map(u => {
                    const org = u.sk_organization_members?.[0]?.sk_organizations
                    return (
                      <tr key={u.id} className="border-b border-border/30 hover:bg-white/5">
                        <td className="p-4">
                          <div className="font-medium text-foreground">{u.email}</div>
                          <div className="text-xs text-muted-foreground">{u.full_name}</div>
                        </td>
                        <td className="p-4">
                          {org ? <><span className="text-foreground">{(org as Record<string, unknown>).name as string}</span> <Badge variant="secondary" className="ml-2 text-xs">{(org as Record<string, unknown>).plan as string}</Badge></> : <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="p-4 font-mono text-xs">{org ? `${((org as Record<string, unknown>).tokens_used as number || 0).toLocaleString()} tokens` : '—'}</td>
                        <td className="p-4 text-muted-foreground text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                        <td className="p-4">
                          <div className="flex gap-1 flex-wrap">
                            <Button size="sm" variant="ghost" className="text-xs h-7 px-2" onClick={() => { const plan = prompt('Set plan (free/pro/unlimited):'); if (plan) adminAction(u.id, 'set_plan', plan); }}>Plan</Button>
                            <Button size="sm" variant="ghost" className="text-xs h-7 px-2" onClick={() => adminAction(u.id, 'reset_usage')}>Reset</Button>
                            <Button size="sm" variant="ghost" className="text-xs h-7 px-2" onClick={() => { const c = prompt('Credits to add:'); if (c) adminAction(u.id, 'add_credits', parseInt(c)); }}>Credits</Button>
                            <Button size="sm" variant="ghost" className="text-xs h-7 px-2 text-amber-400" onClick={() => startImpersonation(u)}>Impersonate</Button>
                            <Button size="sm" variant="ghost" className="text-xs h-7 px-2 text-red-400" onClick={() => adminAction(u.id, 'deactivate')}>Deactivate</Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Organizations Tab */}
        {tab === 'orgs' && (
          <div className="glass-card rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Organization</th>
                  <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Owner</th>
                  <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Members</th>
                  <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Plan</th>
                  <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Usage</th>
                  <th className="text-left p-4 text-muted-foreground font-mono text-xs uppercase">Created</th>
                </tr>
              </thead>
              <tbody>
                {orgs.map((o: Record<string, unknown>) => (
                  <tr key={o.id as string} className="border-b border-border/30 hover:bg-white/5">
                    <td className="p-4 font-medium text-foreground">{o.name as string}</td>
                    <td className="p-4 text-muted-foreground text-xs">{((o.users as Record<string, unknown>)?.email as string) || '—'}</td>
                    <td className="p-4 font-mono text-xs">{(o.sk_organization_members as Array<unknown>)?.[0] ? String((o.sk_organization_members as Array<Record<string, unknown>>)[0]?.count ?? '?') : '?'}</td>
                    <td className="p-4"><Badge variant="secondary">{o.plan as string}</Badge></td>
                    <td className="p-4 font-mono text-xs">{((o.tokens_used as number) || 0).toLocaleString()} / {((o.token_limit as number) || 0).toLocaleString()}</td>
                    <td className="p-4 text-muted-foreground text-xs">{new Date(o.created_at as string).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Webhooks Tab (#7) */}
        {tab === 'webhooks' && (
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="p-4 border-b border-border/30">
              <h3 className="font-semibold text-foreground">Recent Webhook Failures</h3>
              <p className="text-xs text-muted-foreground mt-1">Stripe webhook events that failed processing. Stripe retries automatically.</p>
            </div>
            {webhookFailures.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">No webhook failures — everything is healthy.</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/30">
                    <th className="text-left p-3 text-muted-foreground font-mono text-xs uppercase">Event Type</th>
                    <th className="text-left p-3 text-muted-foreground font-mono text-xs uppercase">Error</th>
                    <th className="text-left p-3 text-muted-foreground font-mono text-xs uppercase">Event ID</th>
                    <th className="text-left p-3 text-muted-foreground font-mono text-xs uppercase">Failed At</th>
                  </tr>
                </thead>
                <tbody>
                  {webhookFailures.map((f: Record<string, unknown>) => (
                    <tr key={f.id as string} className="border-b border-border/20 hover:bg-white/5">
                      <td className="p-3"><Badge variant="secondary" className="text-xs">{f.event_type as string}</Badge></td>
                      <td className="p-3 text-red-400 text-xs max-w-xs truncate">{f.error_message as string}</td>
                      <td className="p-3 font-mono text-xs text-muted-foreground">{(f.event_id as string)?.slice(0, 20)}...</td>
                      <td className="p-3 text-muted-foreground text-xs">{new Date(f.failed_at as string).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* System Tab */}
        {tab === 'system' && (
          <div className="space-y-6">
            <Card className="glass-card">
              <CardHeader><CardTitle className="text-base">Recent Admin Actions</CardTitle></CardHeader>
              <CardContent>
                {actions.length ? (
                  <div className="space-y-2">
                    {actions.slice(0, 20).map((a: Record<string, unknown>) => (
                      <div key={a.id as string} className="flex items-center justify-between p-3 bg-white/5 rounded-lg text-sm">
                        <div>
                          <span className="font-medium text-foreground">{a.action_type as string}</span>
                          <span className="text-muted-foreground ml-2">by {((a.users as Record<string, unknown>)?.email as string) || 'admin'}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(a.created_at as string).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-muted-foreground text-sm">No admin actions yet.</p>}
              </CardContent>
            </Card>

            <Separator />

            <Card className="glass-card">
              <CardHeader><CardTitle className="text-base">System Overview</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-white/5 rounded-lg text-center">
                    <div className="text-2xl font-bold text-foreground">{users.length}</div>
                    <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Total Users</div>
                  </div>
                  <div className="p-4 bg-white/5 rounded-lg text-center">
                    <div className="text-2xl font-bold text-foreground">{orgs.length}</div>
                    <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Organizations</div>
                  </div>
                  <div className="p-4 bg-white/5 rounded-lg text-center">
                    <div className="text-2xl font-bold text-emerald-400">{orgs.filter((o: Record<string, unknown>) => o.plan !== 'free').length}</div>
                    <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Paid Plans</div>
                  </div>
                  <div className="p-4 bg-white/5 rounded-lg text-center">
                    <div className="text-2xl font-bold text-foreground">{actions.length}</div>
                    <div className="text-xs text-muted-foreground font-mono uppercase mt-1">Admin Actions</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
