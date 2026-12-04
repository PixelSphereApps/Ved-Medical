const buckets = new Map<string, number[]>();

function checkInMemoryRateLimit(
  key: string,
  limit: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (buckets.get(key) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= limit) {
    buckets.set(key, timestamps);
    return false;
  }

  timestamps.push(now);
  buckets.set(key, timestamps);
  return true;
}

/**
 * Distributed sliding/fixed-window rate limiter using Upstash Redis REST API
 * when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are configured,
 * with an automatic in-memory fallback for local development.
 */
export async function checkRateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000
): Promise<boolean> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    return checkInMemoryRateLimit(key, limit, windowMs);
  }

  const windowBucket = Math.floor(Date.now() / windowMs);
  const redisKey = `rl:${key}:${windowBucket}`;
  const ttlSeconds = Math.ceil(windowMs / 1000) + 5;

  try {
    const res = await fetch(`${redisUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['EXPIRE', redisKey, ttlSeconds, 'NX'],
      ]),
      cache: 'no-store',
    });

    if (!res.ok) {
      return checkInMemoryRateLimit(key, limit, windowMs);
    }

    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 0);
    return count <= limit;
  } catch {
    return checkInMemoryRateLimit(key, limit, windowMs);
  }
}
