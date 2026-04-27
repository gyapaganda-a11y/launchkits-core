import { createServerClient } from './supabase'
import crypto from 'crypto'

/**
 * Create an invitation and return the token.
 */
export async function createInvitation(orgId: string, email: string, invitedBy: string, role: 'admin' | 'member' = 'member') {
  const supabase = createServerClient()
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7)

  const { data, error } = await supabase
    .from('sk_invitations')
    .insert({
      org_id: orgId,
      email: email.toLowerCase().trim(),
      token,
      role,
      invited_by: invitedBy,
      expires_at: expiresAt.toISOString(),
    })
    .select()
    .single()

  if (error) throw new Error('Failed to create invitation: ' + error.message)
  return { invitation: data, token, acceptUrl: `${process.env.NEXT_PUBLIC_APP_URL}/invite/${token}` }
}

/**
 * Accept an invitation by token.
 */
export async function acceptInvitation(token: string, userId: string) {
  const supabase = createServerClient()

  // Find valid invitation
  const { data: invite } = await supabase
    .from('sk_invitations')
    .select('*')
    .eq('token', token)
    .eq('accepted', false)
    .gt('expires_at', new Date().toISOString())
    .single()

  if (!invite) throw new Error('Invalid or expired invitation')

  // Check user email matches
  const { data: user } = await supabase.from('sk_users').select('email').eq('id', userId).single()
  if (!user || user.email.toLowerCase() !== invite.email.toLowerCase()) {
    throw new Error('This invitation was sent to a different email address')
  }

  // Check if already a member
  const { data: existing } = await supabase
    .from('sk_organization_members')
    .select('id')
    .eq('org_id', invite.org_id)
    .eq('user_id', userId)
    .single()

  if (existing) {
    // Already a member — just mark invite accepted
    await supabase.from('sk_invitations').update({ accepted: true }).eq('id', invite.id)
    return invite
  }

  // Create membership
  const { error: memberError } = await supabase
    .from('sk_organization_members')
    .insert({
      org_id: invite.org_id,
      user_id: userId,
      role: invite.role,
      accepted_at: new Date().toISOString(),
    })

  if (memberError) throw new Error('Failed to join organization: ' + memberError.message)

  // Mark invitation as accepted
  await supabase.from('sk_invitations').update({ accepted: true }).eq('id', invite.id)

  return invite
}

/**
 * Get pending invitations for an org.
 */
export async function getPendingInvitations(orgId: string) {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('sk_invitations')
    .select('*')
    .eq('org_id', orgId)
    .eq('accepted', false)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
  return data || []
}
