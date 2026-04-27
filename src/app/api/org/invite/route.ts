import { NextResponse } from 'next/server'
import { getUserOrg } from '@/lib/usage'
import { createInvitation, getPendingInvitations } from '@/lib/invitations'
import { sendEmail } from '@/lib/email'
import { withAuth } from '@/lib/api-handler'

export const GET = withAuth(async ({ user }) => {
  const membership = await getUserOrg(user.id)
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Not authorized' } }, { status: 403 })
  }

  const org = membership.sk_organizations as unknown as { id: string }
  const invitations = await getPendingInvitations(org.id)
  return NextResponse.json({ invitations })
})

export const POST = withAuth(async ({ req, user }) => {
  const membership = await getUserOrg(user.id)
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Only owners and admins can invite' } }, { status: 403 })
  }

  const org = membership.sk_organizations as unknown as { id: string; name: string }
  const { email, role } = await req.json()
  if (!email) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Email required' } }, { status: 400 })

  const result = await createInvitation(org.id, email, user.id, role || 'member')

  await sendEmail({
    to: email,
    template: 'welcome',
    data: { name: email.split('@')[0], plan: `Invitation to ${org.name}`, dashboardUrl: result.acceptUrl },
  })

  return NextResponse.json({ success: true, invitation: result.invitation, acceptUrl: result.acceptUrl })
}, { maxRequests: 20, windowMs: 60_000 })
