/**
 * Simple in-memory rate limiter for server actions.
 * For production at scale, replace with Redis-backed (e.g., @upstash/ratelimit).
 *
 * This works well for single-instance deployments (Vercel serverless has shared
 * memory within the same lambda instance for warm starts).
 */
const attempts = new Map<string, { count: number; resetAt: number }>()

// Clean up stale entries every 5 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000
let lastCleanup = Date.now()

function cleanup() {
  const now = Date.now()
  if (now - lastCleanup < CLEANUP_INTERVAL) return
  lastCleanup = now
  for (const [key, val] of attempts) {
    if (val.resetAt <= now) attempts.delete(key)
  }
}

/**
 * Check if a key is rate limited.
 * @param key - Identifier (e.g., staff_id or IP)
 * @param maxAttempts - Max attempts within window
 * @param windowMs - Time window in milliseconds
 * @returns { limited: boolean, remaining: number, retryAfterMs: number }
 */
export function checkRateLimit(
  key: string,
  maxAttempts: number = 5,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): { limited: boolean; remaining: number; retryAfterMs: number } {
  cleanup()

  const now = Date.now()
  const entry = attempts.get(key)

  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs })
    return { limited: false, remaining: maxAttempts - 1, retryAfterMs: 0 }
  }

  entry.count++

  if (entry.count > maxAttempts) {
    return {
      limited: true,
      remaining: 0,
      retryAfterMs: entry.resetAt - now,
    }
  }

  return { limited: false, remaining: maxAttempts - entry.count, retryAfterMs: 0 }
}

/**
 * Reset rate limit for a key (e.g., after successful login).
 */
export function resetRateLimit(key: string): void {
  attempts.delete(key)
}
