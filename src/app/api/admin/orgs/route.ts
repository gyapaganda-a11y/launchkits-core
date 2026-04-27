import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { verifyAdmin } from '@/lib/admin'
import { withAuth } from '@/lib/api-handler'

export const GET = withAuth(async ({ user }) => {
  if (!(await verifyAdmin(user.id))) return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } }, { status: 403 })

  const supabase = createServerClient()
  const { data: orgs } = await supabase
    .from('sk_organizations')
    .select('*, sk_organization_members(count), sk_users!sk_organizations_owner_id_fkey(email)')
    .order('created_at', { ascending: false })

  return NextResponse.json({ organizations: orgs || [] })
})
