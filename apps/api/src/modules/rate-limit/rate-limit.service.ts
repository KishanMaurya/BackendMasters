import { Injectable } from '@nestjs/common';
import type { RateLimitBucket, RateLimitResult } from '@backendmasters/shared';
import { FixedWindowLimiter } from './fixed-window-limiter.js';
import { BUCKET_RULES, DIRECT_RULE } from './rate-limit.policy.js';

@Injectable()
export class RateLimitService {
  private readonly limiter = new FixedWindowLimiter();

  check(bucket: RateLimitBucket, key: string, now?: number): RateLimitResult {
    return this.limiter.hit(`${bucket}:${key}`, BUCKET_RULES[bucket], now);
  }

  checkDirect(address: string, now?: number): RateLimitResult {
    return this.limiter.hit(`direct:${address}`, DIRECT_RULE, now);
  }
}
