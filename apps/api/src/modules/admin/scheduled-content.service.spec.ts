import type { SupabaseService } from '../../supabase/supabase.service.js';
import type { RateLimitService } from '../rate-limit/rate-limit.service.js';
import type { RevalidationService } from './revalidation.service.js';
import { SCHEDULED_LOOKBACK_MS, ScheduledContentService } from './scheduled-content.service.js';

function setup(results: { count: number | null; error?: { message: string } | null }[]) {
  const windows: { gt: string; lte: string }[] = [];
  const query = {
    select: () => query,
    eq: () => query,
    gt(_: string, value: string) {
      windows.push({ gt: value, lte: '' });
      return query;
    },
    lte(_: string, value: string) {
      (windows.at(-1) as { lte: string }).lte = value;
      const next = results.shift();
      return Promise.resolve({ count: next?.count ?? 0, error: next?.error ?? null });
    },
  };
  const supabase = { isConfigured: true, publicClient: { from: () => query } };
  const revalidation = { revalidateContent: vi.fn(() => Promise.resolve(true)) };
  const limits = { prune: vi.fn(() => Promise.resolve()) };
  const service = new ScheduledContentService(
    supabase as unknown as SupabaseService,
    revalidation as unknown as RevalidationService,
    limits as unknown as RateLimitService,
  );
  return { service, revalidation, limits, windows };
}

const T1 = new Date('2030-01-01T00:01:00Z');
const T2 = new Date('2030-01-01T00:02:00Z');

describe('ScheduledContentService', () => {
  it('stays quiet when nothing has come due', async () => {
    const { service, revalidation } = setup([{ count: 0 }]);
    await service.check(T1);
    expect(revalidation.revalidateContent).not.toHaveBeenCalled();
  });

  it('refreshes the site when an article comes due, then moves its window on', async () => {
    const { service, revalidation, windows } = setup([{ count: 1 }, { count: 0 }]);
    await service.check(T1);
    await service.check(T2);
    expect(revalidation.revalidateContent).toHaveBeenCalledOnce();
    expect(windows[1]?.gt).toBe(T1.toISOString());
  });

  it('retries the same window when the site could not be told', async () => {
    const { service, revalidation, windows } = setup([{ count: 1 }, { count: 1 }]);
    revalidation.revalidateContent.mockResolvedValueOnce(false);
    await service.check(T1);
    await service.check(T2);
    expect(windows[1]?.gt).toBe(windows[0]?.gt);
    expect(revalidation.revalidateContent).toHaveBeenCalledTimes(2);
  });

  it('retries the same window after a database error', async () => {
    const { service, windows } = setup([{ count: null, error: { message: 'down' } }, { count: 0 }]);
    await service.check(T1);
    await service.check(T2);
    expect(windows[1]?.gt).toBe(windows[0]?.gt);
  });

  it('looks back a fixed window when run by the outside scheduler', async () => {
    const { service, revalidation, limits, windows } = setup([{ count: 1 }]);
    await service.runFromScheduler(T2);
    expect(windows[0]).toEqual({
      gt: new Date(T2.getTime() - SCHEDULED_LOOKBACK_MS).toISOString(),
      lte: T2.toISOString(),
    });
    expect(revalidation.revalidateContent).toHaveBeenCalledOnce();
    expect(limits.prune).toHaveBeenCalledOnce();
  });

  it('does not start a timer on Lambda, where EventBridge runs it instead', () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'backendmasters-api');
    const { service } = setup([]);
    service.onModuleInit();
    expect((service as unknown as { timer?: unknown }).timer).toBeUndefined();
    vi.unstubAllEnvs();
  });

  it('does not start a timer without Supabase', () => {
    const { service } = setup([]);
    (service as unknown as { supabase: { isConfigured: boolean } }).supabase.isConfigured = false;
    service.onModuleInit();
    expect((service as unknown as { timer?: unknown }).timer).toBeUndefined();
  });
});
