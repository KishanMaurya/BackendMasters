import { createHash } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { SupabaseService } from '../../supabase/supabase.service.js';
import { FixedWindowLimiter, type LimitOutcome, type WindowRule } from './fixed-window-limiter.js';

const ALLOWED: LimitOutcome = { allowed: true, retryAfterSeconds: 0 };

/** Where hits are counted. */
export interface RateLimitStore {
  hit(key: string, rule: WindowRule): Promise<LimitOutcome>;
  /** Removes windows that have ended, where the store doesn't do it itself. */
  prune(): Promise<void>;
}

/** Counts in this process. Exact only while one copy of the API runs. Used without Supabase. */
export class MemoryRateLimitStore implements RateLimitStore {
  private readonly limiter = new FixedWindowLimiter();

  hit(key: string, rule: WindowRule): Promise<LimitOutcome> {
    return Promise.resolve(this.limiter.hit(key, rule));
  }

  prune(): Promise<void> {
    return Promise.resolve();
  }
}

/**
 * Counts in Postgres, so every copy of the API shares one count. That's what makes limits hold
 * on AWS Lambda, where many copies run at once and each can be discarded at any time.
 * Fails open, like the website's check: a database problem never blocks readers.
 */
export class DatabaseRateLimitStore implements RateLimitStore {
  private readonly logger = new Logger(DatabaseRateLimitStore.name);

  constructor(private readonly supabase: SupabaseService) {}

  async hit(key: string, { limit, windowMs }: WindowRule): Promise<LimitOutcome> {
    try {
      const { data, error } = await this.supabase.adminClient
        .rpc('rate_limit_hit', { p_key: hashKey(key), p_limit: limit, p_window_ms: windowMs })
        .single();
      if (error || !data) throw new Error(error?.message ?? 'no result');
      return { allowed: data.allowed, retryAfterSeconds: data.retry_after_seconds };
    } catch (error) {
      this.logger.error(`Counting a rate-limit hit failed: ${messageOf(error)}`);
      return ALLOWED;
    }
  }

  async prune(): Promise<void> {
    try {
      const { error } = await this.supabase.adminClient.rpc('rate_limit_prune');
      if (error) throw new Error(error.message);
    } catch (error) {
      this.logger.error(`Pruning rate-limit windows failed: ${messageOf(error)}`);
    }
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Keys hold addresses and account hashes. Only a hash of each is stored. */
export function hashKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}
