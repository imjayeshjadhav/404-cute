/**
 * Best-effort abuse controls for the one expensive endpoint (postcard images).
 *
 * LIMITATION, stated plainly: these live in the memory of one server
 * instance. On a serverless host every instance counts separately, so they
 * blunt a single noisy client but do not stop a determined, distributed one.
 * Real protection needs the platform (for example a rate-limit rule in the
 * Vercel Firewall). What this adds on top: images are cached at the CDN, so
 * repeat requests rarely reach the app, and rendering is capped to a few
 * at a time so a burst cannot exhaust the server.
 */
interface Bucket {
  count: number;
  reset: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5_000;

export interface RateResult {
  ok: boolean;
  remaining: number;
  /** Seconds until the window resets (always at least 1 when blocked). */
  retryAfter: number;
}

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateResult {
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
    // Still too many live keys: drop the oldest half rather than grow without bound.
    if (buckets.size > MAX_BUCKETS) {
      let n = 0;
      for (const k of buckets.keys()) {
        buckets.delete(k);
        if (++n >= MAX_BUCKETS / 2) break;
      }
    }
  }
  let b = buckets.get(key);
  if (!b || b.reset <= now) {
    b = { count: 0, reset: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  const ok = b.count <= limit;
  return { ok, remaining: Math.max(0, limit - b.count), retryAfter: ok ? 0 : Math.max(1, Math.ceil((b.reset - now) / 1000)) };
}

/** Test helper. */
export function resetLimits() {
  buckets.clear();
}

/** The client's address as the platform reports it. Spoofable on hosts that do not overwrite the header. */
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || headers.get("x-real-ip") || "anonymous").slice(0, 64);
}

/** Runs `fn` if fewer than `max` are already running; otherwise reports busy instead of queueing. */
export function createGate(max: number) {
  let active = 0;
  return {
    get active() {
      return active;
    },
    async run<T>(fn: () => Promise<T>): Promise<{ busy: true } | { busy: false; value: T }> {
      if (active >= max) return { busy: true };
      active += 1;
      try {
        return { busy: false, value: await fn() };
      } finally {
        active -= 1;
      }
    },
  };
}
