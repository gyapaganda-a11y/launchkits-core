import { NextResponse } from 'next/server'
import { acceptInvitation } from '@/lib/invitations'
import { withAuth } from '@/lib/api-handler'

export const POST = withAuth(async ({ req, user }) => {
  const { token } = await req.json()
  if (!token) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Missing token' } }, { status: 400 })

  const invite = await acceptInvitation(token, user.id)
  return NextResponse.json({ success: true, orgId: invite.org_id })
}, { maxRequests: 10, windowMs: 60_000 })
