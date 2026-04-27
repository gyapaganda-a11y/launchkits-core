import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { getUserOrg } from '@/lib/usage'
import { withAuth } from '@/lib/api-handler'

export const GET = withAuth(async ({ user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'No organization' } }, { status: 400 })

  const org = membership.sk_organizations as unknown as { id: string }
  const { data: members } = await supabase
    .from('sk_organization_members')
    .select('*, sk_users(email, full_name, last_active)')
    .eq('org_id', org.id)
    .order('role')
    .order('accepted_at')

  return NextResponse.json({ members: members || [], userRole: membership.role })
})

export const DELETE = withAuth(async ({ req, user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership || membership.role !== 'owner') {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Only owners can remove members' } }, { status: 403 })
  }

  const { memberId } = await req.json()
  if (!memberId) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Missing memberId' } }, { status: 400 })

  const org = membership.sk_organizations as unknown as { id: string }
  const { data: target } = await supabase
    .from('sk_organization_members')
    .select('user_id, role')
    .eq('id', memberId)
    .single()

  if (!target) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Member not found' } }, { status: 404 })
  if (target.user_id === user.id) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Cannot remove yourself' } }, { status: 400 })
  if (target.role === 'owner') return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Cannot remove the owner' } }, { status: 400 })

  await supabase.from('sk_organization_members').delete().eq('id', memberId).eq('org_id', org.id)
  return NextResponse.json({ success: true })
}, { maxRequests: 10, windowMs: 60_000 })
