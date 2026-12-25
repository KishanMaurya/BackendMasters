import { Injectable } from '@nestjs/common';
import type { RateLimitBucket, RateLimitResult } from '@backendmasters/shared';
import { SupabaseService } from '../../supabase/supabase.service.js';
import { BUCKET_RULES, DIRECT_RULE } from './rate-limit.policy.js';
import {
  DatabaseRateLimitStore,
  MemoryRateLimitStore,
  type RateLimitStore,
} from './rate-limit.store.js';

@Injectable()
export class RateLimitService {
  private readonly store: RateLimitStore;

  constructor(supabase: SupabaseService) {
    this.store = supabase.isConfigured
      ? new DatabaseRateLimitStore(supabase)
      : new MemoryRateLimitStore();
  }

  check(bucket: RateLimitBucket, key: string): Promise<RateLimitResult> {
    return this.store.hit(`${bucket}:${key}`, BUCKET_RULES[bucket]);
  }

  checkDirect(address: string): Promise<RateLimitResult> {
    return this.store.hit(`direct:${address}`, DIRECT_RULE);
  }

  prune(): Promise<void> {
    return this.store.prune();
  }
}
