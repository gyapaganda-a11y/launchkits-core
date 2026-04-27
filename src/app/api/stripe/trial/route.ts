import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createServerClient } from '@/lib/supabase'
import { getUserOrg } from '@/lib/usage'
import { withAuth } from '@/lib/api-handler'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const TRIAL_DAYS = 14

export const POST = withAuth(async ({ req, user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership || membership.role !== 'owner') {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Only owners can start trials' } }, { status: 403 })
  }

  const org = membership.sk_organizations as unknown as { id: string; stripe_customer_id: string | null; is_trial: boolean }
  if (org.is_trial) return NextResponse.json({ error: { code: 'CONFLICT', message: 'Trial already active' } }, { status: 409 })

  const { priceId, withCard } = await req.json()
  if (!priceId) return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Missing priceId' } }, { status: 400 })

  if (withCard) {
    let customerId = org.stripe_customer_id
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email || '', metadata: { org_id: org.id } })
      customerId = customer.id
      await supabase.from('sk_organizations').update({ stripe_customer_id: customerId }).eq('id', org.id)
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: { trial_period_days: TRIAL_DAYS },
      success_url: `${APP_URL}/dashboard?trial=started`,
      cancel_url: `${APP_URL}/dashboard`,
      metadata: { org_id: org.id },
    })

    return NextResponse.json({ url: session.url })
  } else {
    const trialEnds = new Date()
    trialEnds.setDate(trialEnds.getDate() + TRIAL_DAYS)

    await supabase.from('sk_organizations').update({
      is_trial: true,
      trial_ends_at: trialEnds.toISOString(),
      plan: 'pro',
      token_limit: 250000,
    }).eq('id', org.id)

    return NextResponse.json({ success: true, trialEndsAt: trialEnds.toISOString() })
  }
}, { maxRequests: 5, windowMs: 60_000 })
