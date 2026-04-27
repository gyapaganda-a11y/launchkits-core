/**
 * In-memory rate limiter.
 * For production at scale, replace with Redis/Upstash.
 * This works for single-instance deployments (Vercel, single server).
 */

const requests = new Map<string, { count: number; resetAt: number }>()

// Clean old entries every 5 minutes
setInterval(() => {
  const now = Date.now()
  for (const [key, val] of requests) {
    if (val.resetAt < now) requests.delete(key)
  }
}, 300_000)

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: number
}

export function rateLimit(
  key: string,
  maxRequests: number = 60,
  windowMs: number = 60_000
): RateLimitResult {
  const now = Date.now()
  const entry = requests.get(key)

  if (!entry || entry.resetAt < now) {
    requests.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: maxRequests - 1, resetAt: now + windowMs }
  }

  entry.count++

  if (entry.count > maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt }
  }

  return { allowed: true, remaining: maxRequests - entry.count, resetAt: entry.resetAt }
}

/**
 * Get rate limit key from request.
 * Uses user ID if authenticated, IP otherwise.
 */
export function getRateLimitKey(req: Request, userId?: string): string {
  if (userId) return `user:${userId}`
  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim() || 'unknown'
  return `ip:${ip}`
}
