import Stripe from 'stripe'
import { createServerClient, PLAN_LIMITS } from './supabase'

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not set')
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2026-04-22.dahlia' as any,
  })
}

export const stripe = new Proxy({} as Stripe, {
  get(_, prop) {
    return (getStripe() as unknown as Record<string | symbol, unknown>)[prop]
  },
})

/**
 * Create checkout session — subscription attaches to the ORG not the user.
 */
export async function createCheckoutSession(orgId: string, email: string, priceId: string) {
  const supabase = createServerClient()
  const { data: org } = await supabase.from('sk_organizations').select('stripe_customer_id').eq('id', orgId).single()

  let customerId = org?.stripe_customer_id
  if (!customerId) {
    const customer = await stripe.customers.create({
      email,
      metadata: { org_id: orgId },
    })
    customerId = customer.id
    await supabase.from('sk_organizations').update({ stripe_customer_id: customerId }).eq('id', orgId)
  }

  return stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?upgraded=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
    metadata: { org_id: orgId },
  })
}

export async function createPortalSession(customerId: string) {
  return stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
  })
}

// Webhook handling is done inline in /api/stripe/webhook/route.ts
// with idempotency, failure logging, and dunning support.
