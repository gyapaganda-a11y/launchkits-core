import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { verifyAdmin } from '@/lib/admin'
import { withAuth } from '@/lib/api-handler'

export const GET = withAuth(async ({ user }) => {
  if (!(await verifyAdmin(user.id))) return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } }, { status: 403 })

  const supabase = createServerClient()
  const { data: actions } = await supabase
    .from('sk_admin_actions')
    .select('*, sk_users!sk_admin_actions_admin_id_fkey(email)')
    .order('created_at', { ascending: false })
    .limit(100)

  return NextResponse.json({ actions: actions || [] })
})
