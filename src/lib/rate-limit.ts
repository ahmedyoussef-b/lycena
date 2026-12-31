import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
  : null;

// Default: 30 requests / 10s per identifier (IP or userId)
export const rateLimit = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(30, '10 s'), analytics: true, prefix: 'lycena:rl' })
  : null;

export async function checkRateLimit(identifier: string) {
  if (!rateLimit) return { success: true, skipped: true as const };
  const result = await rateLimit.limit(identifier);
  return { ...result, skipped: false as const };
}
