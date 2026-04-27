import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { getUserOrg } from '@/lib/usage'
import { withAuth } from '@/lib/api-handler'
import crypto from 'crypto'

export const GET = withAuth(async ({ user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'No organization' } }, { status: 404 })

  const org = membership.sk_organizations as unknown as { id: string }
  const { data: keys } = await supabase
    .from('sk_api_keys')
    .select('id, name, key_hash, last_used, created_at')
    .eq('org_id', org.id)
    .order('created_at', { ascending: false })

  const masked = (keys || []).map(k => ({
    ...k,
    key_preview: '••••••••' + k.key_hash.slice(-8),
  }))

  return NextResponse.json({ keys: masked })
})

export const POST = withAuth(async ({ req, user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Only owners and admins can create API keys' } }, { status: 403 })
  }

  const org = membership.sk_organizations as unknown as { id: string }
  const { name } = await req.json()

  const rawKey = 'lk_' + crypto.randomBytes(32).toString('hex')
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex')

  const { data, error } = await supabase
    .from('sk_api_keys')
    .insert({ org_id: org.id, created_by: user.id, key_hash: keyHash, name: name || 'Default' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: { code: 'INTERNAL', message: error.message } }, { status: 500 })

  return NextResponse.json({ key: rawKey, id: data.id, name: data.name, message: "Save this key now. It won't be shown again." })
}, { maxRequests: 10, windowMs: 60_000 })

export const DELETE = withAuth(async ({ req, user }) => {
  const supabase = createServerClient()
  const membership = await getUserOrg(user.id)
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Not authorized' } }, { status: 403 })
  }

  const { keyId } = await req.json()
  const org = membership.sk_organizations as unknown as { id: string }
  await supabase.from('sk_api_keys').delete().eq('id', keyId).eq('org_id', org.id)

  return NextResponse.json({ success: true })
}, { maxRequests: 10, windowMs: 60_000 })
