import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { onLambda } from '../../common/http/lambda.js';
import { SupabaseService } from '../../supabase/supabase.service.js';
import { RateLimitService } from '../rate-limit/rate-limit.service.js';
import { RevalidationService } from './revalidation.service.js';

const CHECK_EVERY_MS = 60_000;

/**
 * How far back a run from the outside scheduler looks. Nothing is remembered between runs on
 * Lambda, and EventBridge can run late, so windows overlap. An article caught twice only
 * refreshes the site twice, which is harmless.
 */
export const SCHEDULED_LOOKBACK_MS = 3 * CHECK_EVERY_MS;

/**
 * Once-a-minute housekeeping. A scheduled article goes live by the clock, with no save to
 * trigger a refresh, so the site's cache has to be told. Ended rate-limit windows are removed.
 *
 * As a long-running server this runs on a timer. On AWS Lambda nothing runs between requests,
 * so an EventBridge schedule calls `runFromScheduler` through ScheduledTasksController.
 * RLS only shows articles that are due, so the anonymous client is enough.
 */
@Injectable()
export class ScheduledContentService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ScheduledContentService.name);
  private timer?: NodeJS.Timeout;
  private lastCheck = new Date();

  constructor(
    private readonly supabase: SupabaseService,
    private readonly revalidation: RevalidationService,
    private readonly limits: RateLimitService,
  ) {}

  onModuleInit(): void {
    if (!this.supabase.isConfigured || onLambda()) return;
    this.timer = setInterval(() => {
      void this.check();
      void this.limits.prune();
    }, CHECK_EVERY_MS);
    // Never keeps the process alive by itself.
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  /** Only moves its window forward once the site has been told, so a failure is retried. */
  async check(now = new Date()): Promise<void> {
    if (await this.refreshIfDue(this.lastCheck, now)) this.lastCheck = now;
  }

  /** One run for an outside scheduler, looking back a fixed window. */
  async runFromScheduler(now = new Date()): Promise<void> {
    if (!this.supabase.isConfigured) return;
    const since = new Date(now.getTime() - SCHEDULED_LOOKBACK_MS);
    await Promise.all([this.refreshIfDue(since, now), this.limits.prune()]);
  }

  /** True once nothing in the window is left to tell the site about. */
  private async refreshIfDue(since: Date, now: Date): Promise<boolean> {
    const { count, error } = await this.supabase.publicClient
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published')
      .gt('published_at', since.toISOString())
      .lte('published_at', now.toISOString());

    if (error) {
      this.logger.error(`Checking scheduled articles failed: ${error.message}`);
      return false;
    }
    if (!count) return true;
    return this.revalidation.revalidateContent();
  }
}
