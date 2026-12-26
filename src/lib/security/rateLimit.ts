interface Bucket {
  timestamps: number[];
  windowMs: number;
}

const buckets = new Map<string, Bucket>();

/** Stops bursts. The daily limits are in `@/lib/usage`. */
export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000,
  unlimited = false,
): { allowed: boolean; retryAfterSec: number } {
  if (unlimited) return { allowed: true, retryAfterSec: 0 };
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [], windowMs };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  // Periodic cleanup to avoid unbounded map growth
  if (buckets.size > 2000) {
    for (const [k, b] of buckets.entries()) {
      // Each bucket is kept for its own window, so a busy minute cannot wipe the hourly counts.
      if (b.timestamps.length === 0 || b.timestamps[b.timestamps.length - 1] < now - b.windowMs) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

