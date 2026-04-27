import { createServerClient, PLAN_LIMITS } from './supabase'

/**
 * Check org-level usage remaining.
 * Usage is pooled across all org members.
 */
export async function checkOrgUsage(orgId: string): Promise<number> {
  const supabase = createServerClient()
  const { data } = await supabase.rpc('sk_check_org_usage', { p_org_id: orgId })
  if (!data || !data.length) return 0
  const remaining = data[0].remaining
  return remaining < 0 ? 0 : remaining
}

/**
 * Increment org usage atomically.
 */
export async function incrementOrgUsage(orgId: string, userId: string, tokens: number): Promise<void> {
  const supabase = createServerClient()
  const { error } = await supabase.rpc('sk_increment_org_usage', {
    p_org_id: orgId,
    p_user_id: userId,
    p_tokens: tokens,
  })
  if (error) throw new Error('Usage tracking failed: ' + error.message)

  // Check if limit reached and send notification
  const { data: org } = await supabase
    .from('sk_organizations')
    .select('name, tokens_used, token_limit, owner_id')
    .eq('id', orgId)
    .single()

  if (org && org.token_limit > 0) {
    const percentage = Math.round((org.tokens_used / org.token_limit) * 100)
    const { data: owner } = await supabase.from('sk_users').select('email, usage_warning_sent_at, limit_email_sent_at').eq('id', org.owner_id).single()

    if (owner) {
      const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

      // 80% warning
      if (percentage >= 80 && percentage < 100 && !owner.usage_warning_sent_at) {
        const { sendEmail } = await import('./email')
        await sendEmail({
          to: owner.email,
          template: 'usage_warning',
          data: { orgName: org.name, used: org.tokens_used, limit: org.token_limit, percentage, dashboardUrl: `${APP_URL}/dashboard` },
        })
        await supabase.from('sk_users').update({ usage_warning_sent_at: new Date().toISOString() }).eq('id', org.owner_id)
      }

      // 100% limit reached
      if (percentage >= 100 && !owner.limit_email_sent_at) {
        const { sendEmail } = await import('./email')
        await sendEmail({
          to: owner.email,
          template: 'limit_reached',
          data: { orgName: org.name, dashboardUrl: `${APP_URL}/dashboard` },
        })
        await supabase.from('sk_users').update({ limit_email_sent_at: new Date().toISOString() }).eq('id', org.owner_id)
      }
    }
  }
}

/**
 * Get the user's active organization.
 */
export async function getUserOrg(userId: string) {
  const supabase = createServerClient()
  const { data: membership } = await supabase
    .from('sk_organization_members')
    .select('org_id, role, sk_organizations(*)')
    .eq('user_id', userId)
    .limit(1)
    .single()

  return membership
}

/**
 * Get per-member usage breakdown.
 */
export async function getMemberUsage(orgId: string) {
  const supabase = createServerClient()
  const { data } = await supabase.rpc('sk_get_member_usage', { p_org_id: orgId })
  return data || []
}

/**
 * Reset org usage (called on billing renewal).
 */
export async function resetOrgUsage(orgId: string): Promise<void> {
  const supabase = createServerClient()
  const now = new Date()
  const periodEnd = new Date(now)
  periodEnd.setMonth(periodEnd.getMonth() + 1)

  await supabase
    .from('sk_organizations')
    .update({
      tokens_used: 0,
      period_start: now.toISOString(),
      period_end: periodEnd.toISOString(),
    })
    .eq('id', orgId)

  // Clear warning email flags for the org owner so emails send again next period
  const { data: org } = await supabase.from('sk_organizations').select('owner_id').eq('id', orgId).single()
  if (org?.owner_id) {
    await supabase.from('sk_users').update({
      usage_warning_sent_at: null,
      limit_email_sent_at: null,
    }).eq('id', org.owner_id)
  }
}
