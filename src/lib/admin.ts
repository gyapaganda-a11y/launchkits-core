import { createServerClient } from './supabase'

/**
 * Verify user is admin — checks is_admin flag on users table.
 * Never trust middleware alone for admin access.
 */
export async function verifyAdmin(userId: string): Promise<boolean> {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('sk_users')
    .select('is_admin')
    .eq('id', userId)
    .single()
  return data?.is_admin === true
}

/**
 * Log an admin action for audit trail.
 */
export async function logAdminAction(
  adminId: string,
  actionType: string,
  targetUserId?: string,
  targetOrgId?: string,
  details?: Record<string, unknown>
) {
  const supabase = createServerClient()
  await supabase.from('sk_admin_actions').insert({
    admin_id: adminId,
    action_type: actionType,
    target_user_id: targetUserId || null,
    target_org_id: targetOrgId || null,
    details: details || {},
  })
}
