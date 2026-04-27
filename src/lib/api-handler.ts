import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from './supabase'
import { rateLimit, getRateLimitKey } from './rate-limit'
import type { User } from '@supabase/supabase-js'

interface HandlerContext {
  req: NextRequest
  user: User
  token: string
}

type AuthenticatedHandler = (ctx: HandlerContext, ...args: any[]) => Promise<NextResponse>

/**
 * Wraps an API route with auth verification, rate limiting, and consistent error handling.
 * Usage:
 *   export const POST = withAuth(async ({ req, user, token }) => { ... })
 *   export const GET = withAuth(async ({ req, user }, { params }) => { ... })
 */
export function withAuth(
  handler: AuthenticatedHandler,
  options?: { maxRequests?: number; windowMs?: number }
) {
  return async (req: NextRequest, ...args: any[]) => {
    try {
      // Auth
      const token = req.headers.get('authorization')?.replace('Bearer ', '')
      if (!token) {
        return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Missing authorization token' } }, { status: 401 })
      }

      const supabase = createServerClient()
      const { data: { user }, error } = await supabase.auth.getUser(token)
      if (error || !user) {
        return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } }, { status: 401 })
      }

      // Rate limit
      const key = getRateLimitKey(req, user.id)
      const limit = rateLimit(key, options?.maxRequests ?? 60, options?.windowMs ?? 60_000)
      if (!limit.allowed) {
        return NextResponse.json(
          { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' } },
          {
            status: 429,
            headers: {
              'Retry-After': String(Math.ceil((limit.resetAt - Date.now()) / 1000)),
              'X-RateLimit-Remaining': '0',
            },
          }
        )
      }

      // Run handler (pass through extra args like route params)
      const response = await handler({ req, user, token }, ...args)

      // Add rate limit headers
      response.headers.set('X-RateLimit-Remaining', String(limit.remaining))
      return response

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Internal server error'
      console.error('[API Error]', req.url, message)
      return NextResponse.json(
        { error: { code: 'INTERNAL', message: process.env.NODE_ENV === 'development' ? message : 'Internal server error' } },
        { status: 500 }
      )
    }
  }
}
