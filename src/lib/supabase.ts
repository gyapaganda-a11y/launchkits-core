import { createClient } from '@supabase/supabase-js'

export function isSupabaseConfigured(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

export function createBrowserClient() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.')
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
}

export function createServerClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export const PLAN_LIMITS = {
  free: 10_000,
  pro: 250_000,
  unlimited: Infinity,
} as const

export const PLAN_PRICES = {
  free: 0,
  pro: 29,
  unlimited: 99,
} as const

export interface Organization {
  id: string
  name: string
  slug: string
  owner_id: string
  plan: 'free' | 'pro' | 'unlimited'
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  tokens_used: number
  token_limit: number
  period_start: string
  period_end: string
  created_at: string
}

export interface OrgMember {
  id: string
  org_id: string
  user_id: string
  role: 'owner' | 'admin' | 'member'
  invited_at: string
  accepted_at: string
  users?: { email: string; full_name: string; last_active: string }
}
