import { Resend } from 'resend'
import { createServerClient } from './supabase'

// Lazy init — don't throw at import time if key is missing
let _resend: Resend | null = null
function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY)
  return _resend
}

const FROM = process.env.EMAIL_FROM || 'ShipKit <noreply@yourdomain.com>'
const REPLY_TO = process.env.EMAIL_REPLY_TO || 'support@yourdomain.com'

// ── Email Templates ──

const templates: Record<string, (data: Record<string, unknown>) => { subject: string; html: string }> = {

  welcome: (data) => ({
    subject: `Welcome to ShipKit, ${data.name || 'there'}!`,
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Welcome aboard!</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        You're all set up on the <strong style="color:#eef0f6;">${data.plan || 'Free'}</strong> plan.
      </p>
      <div style="margin:24px 0;">
        <a href="${data.dashboardUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#818cf8;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Go to Dashboard</a>
      </div>
      <p style="color:#8b92a8;font-size:13px;">Need help? Reply to this email — we read every message.</p>
    `),
  }),

  payment_failed: (data) => ({
    subject: 'Action required: Payment failed',
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Payment failed</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        We couldn't process your payment for <strong style="color:#eef0f6;">${data.orgName}</strong>.
        Your account will remain active for ${data.graceDays || 7} days while you update your payment method.
      </p>
      <div style="margin:24px 0;">
        <a href="${data.portalUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#f87171;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Update Payment Method</a>
      </div>
    `),
  }),

  payment_reminder: (data) => ({
    subject: 'Reminder: Update your payment method',
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Payment still needed</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        Your payment for <strong style="color:#eef0f6;">${data.orgName}</strong> is still outstanding.
        Your access will be suspended in ${data.daysLeft || 4} days unless payment is resolved.
      </p>
      <div style="margin:24px 0;">
        <a href="${data.portalUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#818cf8;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Update Payment</a>
      </div>
    `),
  }),

  account_suspended: (data) => ({
    subject: 'Your account has been suspended',
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Account suspended</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        Access to <strong style="color:#eef0f6;">${data.orgName}</strong> has been suspended due to unpaid invoices.
        Update your payment to restore access immediately.
      </p>
      <div style="margin:24px 0;">
        <a href="${data.portalUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#818cf8;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Restore Access</a>
      </div>
    `),
  }),

  payment_restored: (data) => ({
    subject: 'Payment received — access restored!',
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">You're back!</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        Payment for <strong style="color:#eef0f6;">${data.orgName}</strong> has been received.
        Your full access has been restored.
      </p>
      <div style="margin:24px 0;">
        <a href="${data.dashboardUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#34d399;color:#0a0f1e;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Go to Dashboard</a>
      </div>
    `),
  }),

  usage_warning: (data) => ({
    subject: `You've used ${data.percentage || 80}% of your credits`,
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Usage alert</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        <strong style="color:#eef0f6;">${data.orgName}</strong> has used ${data.used?.toLocaleString()} of ${data.limit?.toLocaleString()} credits this period (${data.percentage}%).
      </p>
      <div style="margin:24px 0;">
        <a href="${data.dashboardUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#818cf8;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Upgrade Plan</a>
      </div>
    `),
  }),

  limit_reached: (data) => ({
    subject: 'Credit limit reached',
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Limit reached</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        <strong style="color:#eef0f6;">${data.orgName}</strong> has reached its credit limit for this billing period.
        Upgrade your plan to continue.
      </p>
      <div style="margin:24px 0;">
        <a href="${data.dashboardUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#818cf8;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Upgrade Now</a>
      </div>
    `),
  }),

  trial_ending: (data) => ({
    subject: 'Your trial ends in 3 days',
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Trial ending soon</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        Your free trial for <strong style="color:#eef0f6;">${data.orgName}</strong> ends on ${data.trialEndDate}.
        ${data.hasCard ? 'Your card on file will be charged automatically.' : 'Add a payment method to continue after your trial.'}
      </p>
      <div style="margin:24px 0;">
        <a href="${data.dashboardUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#818cf8;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Manage Subscription</a>
      </div>
    `),
  }),

  cancel_confirmation: (data) => ({
    subject: 'Your subscription has been cancelled',
    html: wrap(`
      <h1 style="font-size:24px;font-weight:800;color:#eef0f6;margin:0 0 8px;">Subscription cancelled</h1>
      <p style="color:#8b92a8;font-size:15px;line-height:1.7;">
        Your ${data.plan} plan for <strong style="color:#eef0f6;">${data.orgName}</strong> will remain active until ${data.accessUntil}.
        After that your account will revert to the Free plan.
      </p>
      <p style="color:#8b92a8;font-size:14px;margin-top:16px;">Changed your mind?</p>
      <div style="margin:16px 0;">
        <a href="${data.reactivateUrl || '#'}" style="display:inline-block;padding:12px 28px;background:#34d399;color:#0a0f1e;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Reactivate Subscription</a>
      </div>
    `),
  }),
}

function wrap(body: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0a0f1e;font-family:-apple-system,sans-serif;">
    <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
      <div style="text-align:center;margin-bottom:32px;">
        <div style="display:inline-block;width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#818cf8,#34d399);margin-bottom:12px;"></div>
        <div style="font-size:18px;font-weight:800;color:#eef0f6;">ShipKit</div>
      </div>
      ${body}
      <div style="margin-top:40px;padding-top:20px;border-top:1px solid rgba(148,163,215,0.1);text-align:center;">
        <p style="font-size:11px;color:#555;margin:0;">ShipKit — Ship your SaaS faster</p>
      </div>
    </div>
  </body></html>`
}

// ── Main send function ──

export async function sendEmail({
  to,
  template,
  data = {},
}: {
  to: string
  template: string
  data?: Record<string, unknown>
}) {
  const tmpl = templates[template]
  if (!tmpl) throw new Error(`Unknown email template: ${template}`)

  const { subject, html } = tmpl(data)
  const supabase = createServerClient()

  try {
    const resend = getResend()
    if (!resend) {
      console.log(`[EMAIL] Would send "${template}" to ${to}: ${subject}`)
      await supabase.from('sk_email_logs').insert({ recipient: to, template, subject, status: 'sent', metadata: { mock: true } })
      return
    }

    const result = await resend.emails.send({
      from: FROM,
      to,
      replyTo: REPLY_TO,
      subject,
      html,
    })

    await supabase.from('sk_email_logs').insert({
      recipient: to,
      template,
      subject,
      status: 'sent',
      metadata: { resend_id: result.data?.id },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(`[EMAIL] Failed to send "${template}" to ${to}:`, message)

    await supabase.from('sk_email_logs').insert({
      recipient: to,
      template,
      subject,
      status: 'failed',
      error: message,
    })
  }
}
