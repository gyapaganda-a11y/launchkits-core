import { NextResponse } from 'next/server'
import { createCheckoutSession } from '@/lib/stripe'
import { getUserOrg } from '@/lib/usage'
import { withAuth } from '@/lib/api-handler'

export const POST = withAuth(async ({ req, user }) => {
  const membership = await getUserOrg(user.id)
  if (!membership) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'No organization' } }, { status: 400 })
  if (membership.role !== 'owner') return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Only org owners can manage billing' } }, { status: 403 })

  const org = membership.sk_organizations as unknown as { id: string }
  const { priceId } = await req.json()
  if (!priceId) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Missing priceId' } }, { status: 400 })

  const session = await createCheckoutSession(org.id, user.email || '', priceId)
  return NextResponse.json({ url: session.url })
}, { maxRequests: 10, windowMs: 60_000 })
