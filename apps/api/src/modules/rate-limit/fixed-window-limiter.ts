export interface WindowRule {
  limit: number;
  windowMs: number;
}

interface Window {
  count: number;
  resetAt: number;
}

export interface LimitOutcome {
  allowed: boolean;
  retryAfterSeconds: number;
}

/** Enough for a busy day of distinct visitors. Past it, the oldest windows go first. */
const MAX_KEYS = 50_000;

/**
 * Counts hits per key in fixed windows, in memory. That's exact while the API runs as one
 * instance, which is how it's deployed. Running several would need a shared store such as Redis.
 */
export class FixedWindowLimiter {
  private readonly windows = new Map<string, Window>();

  constructor(private readonly maxKeys = MAX_KEYS) {}

  hit(key: string, { limit, windowMs }: WindowRule, now = Date.now()): LimitOutcome {
    let window = this.windows.get(key);
    if (!window || window.resetAt <= now) {
      // Re-inserting keeps the map in order of window start, so eviction drops the oldest.
      this.windows.delete(key);
      window = { count: 0, resetAt: now + windowMs };
      this.windows.set(key, window);
      this.evict(now);
    }

    window.count += 1;
    if (window.count <= limit) return { allowed: true, retryAfterSeconds: 0 };
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((window.resetAt - now) / 1000)),
    };
  }

  get size(): number {
    return this.windows.size;
  }

  /** Drops expired windows, then the oldest ones if there are still too many. */
  private evict(now: number): void {
    if (this.windows.size <= this.maxKeys) return;
    for (const [key, window] of this.windows) {
      if (window.resetAt <= now) this.windows.delete(key);
    }
    for (const key of this.windows.keys()) {
      if (this.windows.size <= this.maxKeys) break;
      this.windows.delete(key);
    }
  }
}
