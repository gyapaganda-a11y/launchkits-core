import { NextResponse } from 'next/server'
import { createPortalSession } from '@/lib/stripe'
import { createServerClient } from '@/lib/supabase'
import { getUserOrg } from '@/lib/usage'
import { withAuth } from '@/lib/api-handler'

export const POST = withAuth(async ({ user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'No organization' } }, { status: 400 })

  const org = membership.sk_organizations as unknown as { stripe_customer_id: string | null }
  if (!org.stripe_customer_id) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'No billing account' } }, { status: 400 })

  const session = await createPortalSession(org.stripe_customer_id)
  return NextResponse.json({ url: session.url })
}, { maxRequests: 10, windowMs: 60_000 })
