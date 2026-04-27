'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Nav } from '@/components/nav'
import { useToast } from '@/components/toast'
import { DemoBanner } from '@/components/demo-banner'

type Member = {
  id: string; user_id: string; role: string; accepted_at: string;
  users: { email: string; full_name: string; last_active: string };
}

type ApiKey = {
  id: string; name: string; key_preview: string; last_used: string | null; created_at: string;
}

type OrgOption = {
  org_id: string; role: string;
  sk_organizations: { id: string; name: string; plan: string; slug: string };
}

const DEMO_MEMBERS: Member[] = [
  { id: 'dm-1', user_id: 'u-1', role: 'owner', accepted_at: '2024-01-15T00:00:00Z', users: { email: 'owner@acme.com', full_name: 'Sarah Chen', last_active: '2024-03-28T14:00:00Z' } },
  { id: 'dm-2', user_id: 'u-2', role: 'admin', accepted_at: '2024-02-01T00:00:00Z', users: { email: 'dev@acme.com', full_name: 'Marcus Johnson', last_active: '2024-03-27T09:30:00Z' } },
  { id: 'dm-3', user_id: 'u-3', role: 'member', accepted_at: '2024-03-10T00:00:00Z', users: { email: 'intern@acme.com', full_name: 'Alex Rivera', last_active: '2024-03-26T16:45:00Z' } },
]

const DEMO_API_KEYS: ApiKey[] = [
  { id: 'dk-1', name: 'Production', key_preview: 'sk_live_...7x9Q', last_used: '2024-03-28T12:00:00Z', created_at: '2024-01-20T00:00:00Z' },
  { id: 'dk-2', name: 'Development', key_preview: 'sk_test_...3mPw', last_used: '2024-03-25T08:00:00Z', created_at: '2024-02-15T00:00:00Z' },
]

const DEMO_ORG = { id: 'demo-org', name: 'Acme Corp', plan: 'pro', slug: 'acme', tokens_used: 187420, token_limit: 250000 }

export default function SettingsPage() {
  const [token, setToken] = useState('')
  const [email, setEmail] = useState('')
  const [members, setMembers] = useState<Member[]>([])
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [newKeyName, setNewKeyName] = useState('')
  const [shownKey, setShownKey] = useState('')
  const [userRole, setUserRole] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [org, setOrg] = useState<Record<string, unknown> | null>(null)
  const [allOrgs, setAllOrgs] = useState<OrgOption[]>([])
  const [currentOrgId, setCurrentOrgId] = useState('')
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isDemo, setIsDemo] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    // Demo mode: skip auth, use mock data
    if (params.get('demo') === 'true') {
      setIsDemo(true)
      setEmail('owner@acme.com')
      setMembers(DEMO_MEMBERS)
      setApiKeys(DEMO_API_KEYS)
      setUserRole('owner')
      setOrg(DEMO_ORG)
      setCurrentOrgId('demo-org')
      setIsAdmin(true)
      setLoading(false)
      return
    }

    async function init() {
      const supabase = createBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { window.location.href = '/auth/login'; return }
      setToken(session.access_token)
      setEmail(session.user.email || '')

      const { data: userData } = await supabase.from('sk_users').select('is_admin').eq('id', session.user.id).single()
      setIsAdmin(userData?.is_admin || false)

      // Load all org memberships (#8 — org switcher)
      const { data: memberships } = await supabase
        .from('sk_organization_members')
        .select('org_id, role, sk_organizations(id, name, plan, slug)')
        .eq('user_id', session.user.id)

      setAllOrgs(memberships as unknown as OrgOption[] || [])

      if (memberships?.length) {
        const first = memberships[0]
        setCurrentOrgId((first.sk_organizations as unknown as { id: string }).id)
        setOrg(first.sk_organizations as unknown as Record<string, unknown>)
        setUserRole(first.role)
      }

      setLoading(false)
    }
    init()
  }, [])

  useEffect(() => {
    if (token && currentOrgId) {
      loadMembers()
      loadApiKeys()
    }
  }, [token, currentOrgId])

  async function loadMembers() {
    const res = await fetch('/api/org/members', { headers: { 'Authorization': `Bearer ${token}` } })
    const data = await res.json()
    setMembers(data.members || [])
  }

  async function loadApiKeys() {
    const res = await fetch('/api/org/keys', { headers: { 'Authorization': `Bearer ${token}` } })
    const data = await res.json()
    setApiKeys(data.keys || [])
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (isDemo) { toast('Demo mode — sign up to invite members', 'info'); return }
    if (!inviteEmail.trim()) return
    setInviteLoading(true)
    const res = await fetch('/api/org/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ email: inviteEmail }),
    })
    const data = await res.json()
    setInviteLoading(false)
    if (data.error) { toast(data.error.message || data.error, 'error'); return }
    toast('Invitation sent to ' + inviteEmail, 'success')
    setInviteEmail('')
  }

  async function handleRemove(memberId: string, memberEmail: string) {
    if (isDemo) { toast('Demo mode — sign up to manage members', 'info'); return }
    if (!confirm(`Remove ${memberEmail} from the organization?`)) return
    await fetch('/api/org/members', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ memberId }),
    })
    toast('Member removed', 'success')
    loadMembers()
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault()
    if (isDemo) { toast('Demo mode — sign up to create API keys', 'info'); return }
    const res = await fetch('/api/org/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ name: newKeyName || 'Default' }),
    })
    const data = await res.json()
    if (data.error) { toast(data.error.message || data.error, 'error'); return }
    setShownKey(data.key)
    setNewKeyName('')
    toast('API key created — copy it now!', 'success')
    loadApiKeys()
  }

  async function handleRevokeKey(keyId: string) {
    if (isDemo) { toast('Demo mode — sign up to manage API keys', 'info'); return }
    if (!confirm('Revoke this API key? This cannot be undone.')) return
    await fetch('/api/org/keys', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ keyId }),
    })
    toast('API key revoked', 'success')
    loadApiKeys()
  }

  function switchOrg(orgId: string) {
    const membership = allOrgs.find(o => o.sk_organizations.id === orgId)
    if (membership) {
      setCurrentOrgId(orgId)
      setOrg(membership.sk_organizations as unknown as Record<string, unknown>)
      setUserRole(membership.role)
    }
  }

  async function handleSignOut() {
    if (isDemo) { window.location.href = '/demo'; return }
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>

  const isOwner = userRole === 'owner'
  const isOrgAdmin = userRole === 'admin' || isOwner
  const orgData = org as Record<string, unknown> | null

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {isDemo && <DemoBanner />}
      <div className="glow-left" />
      <div className="glow-right" style={{ top: '40%' }} />

      <div className={isDemo ? 'mt-10' : ''}>
        <Nav email={email} plan={orgData?.plan as string} isAdmin={isAdmin} onSignOut={handleSignOut} backUrl={isDemo ? '/dashboard?demo=true' : '/dashboard'} backLabel="Dashboard" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Org Switcher (#8) */}
        {allOrgs.length > 1 && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground font-mono uppercase">Workspace:</span>
            <select
              value={currentOrgId}
              onChange={e => switchOrg(e.target.value)}
              className="bg-card border border-border/50 rounded-lg px-3 py-1.5 text-sm text-foreground"
            >
              {allOrgs.map(o => (
                <option key={o.sk_organizations.id} value={o.sk_organizations.id}>
                  {o.sk_organizations.name} ({o.role})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Org Overview */}
        <Card className="glass-card">
          <CardHeader><CardTitle>{orgData?.name as string || 'Organization'}</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Plan</div>
                <Badge variant="secondary">{orgData?.plan as string || 'free'}</Badge>
              </div>
              <div>
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Members</div>
                <div className="text-lg font-bold text-foreground">{members.length}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Usage</div>
                <div className="text-sm font-mono text-foreground">{((orgData?.tokens_used as number) || 0).toLocaleString()} / {((orgData?.token_limit as number) || 0).toLocaleString()}</div>
                <Progress value={orgData?.token_limit ? ((orgData?.tokens_used as number || 0) / (orgData?.token_limit as number)) * 100 : 0} className="h-1.5 mt-1" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground font-mono uppercase mb-1">Your Role</div>
                <Badge className={isOwner ? 'bg-indigo-500 text-white' : ''}>{userRole}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Team Members */}
        <Card className="glass-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Team Members</CardTitle>
              <span className="text-xs text-muted-foreground font-mono">{members.length} members</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {members.map(m => (
              <div key={m.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-emerald-400 flex items-center justify-center text-white text-xs font-bold">
                    {(m.users?.full_name || m.users?.email || '?')[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">{m.users?.full_name || m.users?.email}</div>
                    <div className="text-xs text-muted-foreground">{m.users?.email} · Joined {new Date(m.accepted_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">{m.role}</Badge>
                  {isOwner && m.role !== 'owner' && (
                    <Button size="sm" variant="ghost" className="text-xs text-red-400 h-7 px-2" onClick={() => handleRemove(m.id, m.users?.email)}>Remove</Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Invite */}
        {isOrgAdmin && (
          <Card className="glass-card">
            <CardHeader><CardTitle className="text-base">Invite Member</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleInvite} className="flex gap-3">
                <Input type="email" placeholder="email@example.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} className="bg-background/50" />
                <Button type="submit" className="bg-indigo-500 hover:bg-indigo-600 text-white whitespace-nowrap" disabled={inviteLoading}>
                  {inviteLoading ? 'Sending...' : 'Send Invite'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* API Keys (#6) */}
        <Card className="glass-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">API Keys</CardTitle>
              <span className="text-xs text-muted-foreground font-mono">{apiKeys.length} keys</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Show newly created key */}
            {shownKey && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                <div className="text-xs text-emerald-400 font-mono uppercase mb-2">New API Key — copy it now, it won&apos;t be shown again</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-sm font-mono text-foreground bg-black/20 rounded px-3 py-2 break-all">{shownKey}</code>
                  <Button size="sm" variant="outline" className="text-xs shrink-0" onClick={() => { navigator.clipboard.writeText(shownKey); toast('Copied!', 'success') }}>Copy</Button>
                </div>
                <Button size="sm" variant="ghost" className="text-xs mt-2 text-muted-foreground" onClick={() => setShownKey('')}>Dismiss</Button>
              </div>
            )}

            {/* Existing keys */}
            {apiKeys.map(k => (
              <div key={k.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div>
                  <div className="text-sm font-medium text-foreground">{k.name}</div>
                  <div className="text-xs text-muted-foreground font-mono">{k.key_preview} · Created {new Date(k.created_at).toLocaleDateString()}</div>
                </div>
                {isOrgAdmin && (
                  <Button size="sm" variant="ghost" className="text-xs text-red-400 h-7" onClick={() => handleRevokeKey(k.id)}>Revoke</Button>
                )}
              </div>
            ))}

            {apiKeys.length === 0 && !shownKey && (
              <p className="text-sm text-muted-foreground text-center py-4">No API keys yet.</p>
            )}

            {/* Create new key */}
            {isOrgAdmin && (
              <form onSubmit={handleCreateKey} className="flex gap-3 pt-2 border-t border-border/30">
                <Input placeholder="Key name (optional)" value={newKeyName} onChange={e => setNewKeyName(e.target.value)} className="bg-background/50" />
                <Button type="submit" variant="outline" className="whitespace-nowrap">Generate Key</Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
