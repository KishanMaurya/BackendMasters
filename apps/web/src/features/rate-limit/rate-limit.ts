import 'server-only';
import { createHash } from 'node:crypto';
import type { RateLimitBucket, RateLimitResult } from '@backendmasters/shared';
import { apiFetch } from '@/lib/api/client';
import { env } from '@/lib/env';

const ALLOWED: RateLimitResult = { allowed: true, retryAfterSeconds: 0 };
const CHECK_TIMEOUT_MS = 1500;

/**
 * The reader's address. Vercel sets both headers itself, so a client can't spoof them there.
 * Locally there's none, and everyone shares one key.
 */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return headers.get('x-real-ip')?.trim() || forwarded || 'local';
}

/** Limits per account without keeping email addresses, even in the API's memory. */
export function accountKey(email: string): string {
  return createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
}

let warnedUnconfigured = false;

/**
 * Asks the API whether this reader may go ahead. Fails open: if the API can't answer, the
 * request goes through, so a limiter problem never takes the site down with it.
 */
export async function checkRateLimit(
  bucket: RateLimitBucket,
  key: string,
): Promise<RateLimitResult> {
  if (!env.REVALIDATE_SECRET) {
    if (process.env.NODE_ENV === 'production' && !warnedUnconfigured) {
      warnedUnconfigured = true;
      console.warn('Rate limits are off: REVALIDATE_SECRET is not set.');
    }
    return ALLOWED;
  }
  try {
    const { data } = await apiFetch<RateLimitResult>('/internal/rate-limit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bucket, key }),
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
    return data;
  } catch {
    return ALLOWED;
  }
}
