import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createServerClient } from '@/lib/supabase'
import { getUserOrg } from '@/lib/usage'
import { withAuth } from '@/lib/api-handler'

export const POST = withAuth(async ({ user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership || membership.role !== 'owner') {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Only owners can reactivate' } }, { status: 403 })
  }

  const org = membership.sk_organizations as unknown as { id: string; stripe_subscription_id: string | null }
  if (!org.stripe_subscription_id) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'No subscription to reactivate' } }, { status: 400 })
  }

  await stripe.subscriptions.update(org.stripe_subscription_id, { cancel_at_period_end: false })
  await supabase.from('sk_organizations').update({ cancel_at_period_end: false }).eq('id', org.id)

  return NextResponse.json({ success: true, message: 'Subscription reactivated!' })
}, { maxRequests: 5, windowMs: 60_000 })
