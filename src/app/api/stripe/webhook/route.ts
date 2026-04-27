import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createServerClient, PLAN_LIMITS } from '@/lib/supabase'
import { sendEmail } from '@/lib/email'
import { isEventProcessed, markEventProcessed, logWebhookFailure } from '@/lib/webhooks'

const PRICE_TO_PLAN: Record<string, { plan: string; limit: number }> = {
  [process.env.STRIPE_PRO_PRICE_ID!]: { plan: 'pro', limit: PLAN_LIMITS.pro },
  [process.env.STRIPE_UNLIMITED_PRICE_ID!]: { plan: 'unlimited', limit: PLAN_LIMITS.unlimited === Infinity ? 999999999 : PLAN_LIMITS.unlimited },
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const GRACE_PERIOD_DAYS = 7

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')
  if (!sig) return NextResponse.json({ error: 'No signature' }, { status: 400 })

  let event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 })
  }

  // Idempotency check
  if (await isEventProcessed(event.id)) {
    return NextResponse.json({ received: true, duplicate: true })
  }

  const supabase = createServerClient()

  try {
    switch (event.type) {

      // ── Subscription created/updated ──
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object
        const customerId = sub.customer as string
        const priceId = sub.items.data[0]?.price.id
        const planInfo = PRICE_TO_PLAN[priceId] || { plan: 'free', limit: PLAN_LIMITS.free }

        const updates: Record<string, unknown> = {
          stripe_subscription_id: sub.id,
        }

        if (sub.status === 'active' || sub.status === 'trialing') {
          updates.plan = planInfo.plan
          updates.token_limit = planInfo.limit
          updates.payment_status = 'current'
          updates.grace_period_ends = null
          updates.dunning_reminder_sent = false
        } else if (sub.status === 'past_due') {
          updates.payment_status = 'past_due'
        }

        // Handle trial
        if (sub.status === 'trialing' && sub.trial_end) {
          updates.is_trial = true
          updates.trial_ends_at = new Date(sub.trial_end * 1000).toISOString()
        } else {
          updates.is_trial = false
        }

        // Handle cancel at period end
        updates.cancel_at_period_end = sub.cancel_at_period_end || false

        await supabase.from('sk_organizations').update(updates).eq('stripe_customer_id', customerId)
        break
      }

      // ── Subscription deleted ──
      case 'customer.subscription.deleted': {
        const sub = event.data.object
        const customerId = sub.customer as string

        await supabase.from('sk_organizations').update({
          plan: 'free',
          token_limit: PLAN_LIMITS.free,
          stripe_subscription_id: null,
          payment_status: 'cancelled',
          is_trial: false,
          cancel_at_period_end: false,
        }).eq('stripe_customer_id', customerId)
        break
      }

      // ── Invoice paid — reset usage + restore access ──
      case 'invoice.paid': {
        const invoice = event.data.object
        const customerId = invoice.customer as string
        const now = new Date()
        const periodEnd = new Date(now)
        periodEnd.setMonth(periodEnd.getMonth() + 1)

        // Get org before update
        const { data: org } = await supabase
          .from('sk_organizations')
          .select('id, name, payment_status, owner_id')
          .eq('stripe_customer_id', customerId)
          .single()

        const wasSuspended = org?.payment_status === 'suspended' || org?.payment_status === 'past_due'

        await supabase.from('sk_organizations').update({
          tokens_used: 0,
          period_start: now.toISOString(),
          period_end: periodEnd.toISOString(),
          payment_status: 'current',
          grace_period_ends: null,
          dunning_reminder_sent: false,
        }).eq('stripe_customer_id', customerId)

        // Clear usage warning flags so emails send again next period
        if (org?.owner_id) {
          await supabase.from('sk_users').update({
            usage_warning_sent_at: null,
            limit_email_sent_at: null,
          }).eq('id', org.owner_id)
        }

        // Send restoration email if was suspended
        if (wasSuspended && org?.owner_id) {
          const { data: owner } = await supabase.from('sk_users').select('email').eq('id', org.owner_id).single()
          if (owner?.email) {
            await sendEmail({
              to: owner.email,
              template: 'payment_restored',
              data: { orgName: org.name, dashboardUrl: `${APP_URL}/dashboard` },
            })
          }
        }
        break
      }

      // ── Payment failed — start dunning ──
      case 'invoice.payment_failed': {
        const invoice = event.data.object
        const customerId = invoice.customer as string

        const gracePeriodEnds = new Date()
        gracePeriodEnds.setDate(gracePeriodEnds.getDate() + GRACE_PERIOD_DAYS)

        const { data: org } = await supabase
          .from('sk_organizations')
          .select('id, name, owner_id, payment_status')
          .eq('stripe_customer_id', customerId)
          .single()

        // Only start dunning if not already in dunning
        if (org && org.payment_status === 'current') {
          await supabase.from('sk_organizations').update({
            payment_status: 'past_due',
            grace_period_ends: gracePeriodEnds.toISOString(),
            dunning_reminder_sent: false,
          }).eq('id', org.id)

          // Send payment failed email
          if (org.owner_id) {
            const { data: owner } = await supabase.from('sk_users').select('email').eq('id', org.owner_id).single()
            if (owner?.email) {
              // Create a portal URL for updating payment
              const customer = await stripe.customers.retrieve(customerId)
              let portalUrl = `${APP_URL}/dashboard`
              try {
                const portal = await stripe.billingPortal.sessions.create({
                  customer: customerId,
                  return_url: `${APP_URL}/dashboard`,
                })
                portalUrl = portal.url
              } catch { /* use dashboard URL as fallback */ }

              await sendEmail({
                to: owner.email,
                template: 'payment_failed',
                data: { orgName: org.name, portalUrl, graceDays: GRACE_PERIOD_DAYS },
              })
            }
          }
        }
        break
      }

      // ── Payment action required ──
      case 'invoice.payment_action_required': {
        const invoice = event.data.object
        const customerId = invoice.customer as string

        const { data: org } = await supabase
          .from('sk_organizations')
          .select('id, name, owner_id')
          .eq('stripe_customer_id', customerId)
          .single()

        if (org?.owner_id) {
          const { data: owner } = await supabase.from('sk_users').select('email').eq('id', org.owner_id).single()
          if (owner?.email) {
            await sendEmail({
              to: owner.email,
              template: 'payment_failed',
              data: { orgName: org.name, portalUrl: `${APP_URL}/dashboard`, graceDays: GRACE_PERIOD_DAYS },
            })
          }
        }
        break
      }
    }

    // Mark as processed
    await markEventProcessed(event.id, event.type)
    return NextResponse.json({ received: true })

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Webhook handler error'
    console.error('[Webhook Error]', event.type, message)
    await logWebhookFailure(event.id, event.type, message, JSON.parse(body))
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
