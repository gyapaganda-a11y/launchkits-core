import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { verifyAdmin, logAdminAction } from '@/lib/admin'
import { withAuth } from '@/lib/api-handler'

export const GET = withAuth(async ({ req, user }) => {
  if (!(await verifyAdmin(user.id))) return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } }, { status: 403 })

  const supabase = createServerClient()
  const search = new URL(req.url).searchParams.get('search') || ''
  const page = parseInt(new URL(req.url).searchParams.get('page') || '0')
  const limit = 50

  let query = supabase
    .from('sk_users')
    .select('*, sk_organization_members(org_id, role, sk_organizations(name, plan, tokens_used))', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * limit, (page + 1) * limit - 1)

  if (search) query = query.ilike('email', `%${search}%`)

  const { data: users, count } = await query
  return NextResponse.json({ users: users || [], total: count || 0, page, limit })
}, { maxRequests: 30, windowMs: 60_000 })

export const PATCH = withAuth(async ({ req, user }) => {
  if (!(await verifyAdmin(user.id))) return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } }, { status: 403 })

  const supabase = createServerClient()
  const { userId, action, value } = await req.json()
  if (!userId || !action) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Missing userId or action' } }, { status: 400 })

  switch (action) {
    case 'set_plan': {
      const { PLAN_LIMITS } = await import('@/lib/supabase')
      const { data: membership } = await supabase.from('sk_organization_members').select('org_id').eq('user_id', userId).eq('role', 'owner').single()
      if (membership) {
        const planLimit = PLAN_LIMITS[value as keyof typeof PLAN_LIMITS] ?? PLAN_LIMITS.free
        await supabase.from('sk_organizations').update({ plan: value, token_limit: planLimit === Infinity ? 999999999 : planLimit }).eq('id', membership.org_id)
      }
      await logAdminAction(user.id, 'set_plan', userId, undefined, { plan: value })
      break
    }
    case 'reset_usage': {
      const { data: membership } = await supabase.from('sk_organization_members').select('org_id').eq('user_id', userId).eq('role', 'owner').single()
      if (membership) await supabase.from('sk_organizations').update({ tokens_used: 0 }).eq('id', membership.org_id)
      await logAdminAction(user.id, 'reset_usage', userId)
      break
    }
    case 'add_credits': {
      const { data: membership } = await supabase.from('sk_organization_members').select('org_id').eq('user_id', userId).eq('role', 'owner').single()
      if (membership) await supabase.rpc('sk_increment_org_usage', { p_org_id: membership.org_id, p_user_id: userId, p_tokens: -(value || 0) })
      await logAdminAction(user.id, 'add_credits', userId, undefined, { credits: value })
      break
    }
    case 'deactivate': {
      await supabase.from('sk_organization_members').delete().eq('user_id', userId)
      await logAdminAction(user.id, 'deactivate', userId)
      break
    }
  }

  return NextResponse.json({ success: true, action })
}, { maxRequests: 20, windowMs: 60_000 })
