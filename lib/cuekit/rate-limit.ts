export type RateLimitResult = { allowed: true } | { allowed: false; retryAfter: number }

/** Best-effort client key from proxy headers. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  return first || request.headers.get('x-real-ip')?.trim() || 'unknown'
}

/**
 * Per-IP sliding-window limiter. Memory is per server instance, so this is a
 * best-effort guard against casual abuse, not a hard global quota.
 */
export function createRateLimiter({
  max,
  windowMs,
  maxKeys = 5_000,
}: {
  max: number
  windowMs: number
  maxKeys?: number
}) {
  const buckets = new Map<string, number[]>()
  return function checkRateLimit(key: string): RateLimitResult {
    const now = Date.now()
    const cutoff = now - windowMs
    const recent = (buckets.get(key) ?? []).filter((ts) => ts > cutoff)
    if (recent.length >= max) {
      buckets.set(key, recent)
      const oldest = recent[0] ?? now
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) }
    }
    recent.push(now)
    buckets.set(key, recent)
    if (buckets.size > maxKeys) {
      for (const [bucketKey, stamps] of buckets) {
        if (!stamps.some((ts) => ts > cutoff)) buckets.delete(bucketKey)
      }
    }
    return { allowed: true }
  }
}

export function tooManyRequests(retryAfter: number, message: string) {
  return Response.json({ error: message }, { status: 429, headers: { 'Retry-After': String(retryAfter) } })
}
