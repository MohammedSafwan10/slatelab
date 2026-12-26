interface Bucket {
  timestamps: number[];
  windowMs: number;
}

const buckets = new Map<string, Bucket>();

/**
 * Simple sliding-window in-memory rate limiter for public hackathon deployments.
 */
export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000,
  cost = 1,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [], windowMs };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length + cost > maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  for (let i = 0; i < cost; i++) bucket.timestamps.push(now);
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

export function getClientIp(request: Request): string {
  // Prefer reverse-proxy-set x-real-ip (Traefik/Coolify) or rightmost x-forwarded-for hop
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "local";
}

/**
 * What one paid route may spend in a day: by one visitor, and by everyone together.
 * A visitor is an IP address, so people on one shared Wi-Fi count as one.
 */
const BUDGETS = {
  board: [15, 500],
  // Each lesson needs a quiz, and another after a language switch.
  scene: [60, 1500],
  tts: [600, 6000],
  "raise-hand": [60, 800],
  check: [80, 1200],
  // Counted per sentence.
  translate: [600, 3000],
} as const;

const DAY = 86_400_000;

/** `null` when allowed, otherwise the sentence to show. */
export function checkBudget(route: keyof typeof BUDGETS, ip: string, cost = 1): string | null {
  const [each, all] = BUDGETS[route];
  if (!checkRateLimit(`day:${route}:${ip}`, each, DAY, cost).allowed) {
    return route === "board" ? `You have made ${each} lessons today. Come back tomorrow.` : "You have reached today's limit. Come back tomorrow.";
  }
  if (!checkRateLimit(`all:${route}`, all, DAY, cost).allowed) return "This demo has reached its limit for today. Come back tomorrow.";
  return null;
}
