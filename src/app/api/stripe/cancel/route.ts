import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createServerClient } from '@/lib/supabase'
import { getUserOrg } from '@/lib/usage'
import { sendEmail } from '@/lib/email'
import { withAuth } from '@/lib/api-handler'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

export const POST = withAuth(async ({ user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership || membership.role !== 'owner') {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Only owners can cancel' } }, { status: 403 })
  }

  const org = membership.sk_organizations as unknown as {
    id: string; name: string; plan: string;
    stripe_subscription_id: string | null; period_end: string
  }

  if (!org.stripe_subscription_id) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'No active subscription' } }, { status: 400 })
  }

  await stripe.subscriptions.update(org.stripe_subscription_id, { cancel_at_period_end: true })
  await supabase.from('sk_organizations').update({ cancel_at_period_end: true }).eq('id', org.id)

  const accessUntil = org.period_end
    ? new Date(org.period_end).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : 'end of billing period'

  if (user.email) {
    await sendEmail({
      to: user.email,
      template: 'cancel_confirmation',
      data: { orgName: org.name, plan: org.plan, accessUntil, reactivateUrl: `${APP_URL}/dashboard` },
    })
  }

  return NextResponse.json({ success: true, accessUntil, message: `Subscription cancelled. Access continues until ${accessUntil}.` })
}, { maxRequests: 5, windowMs: 60_000 })
