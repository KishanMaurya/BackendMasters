import type { SupabaseService } from '../../supabase/supabase.service.js';
import { DatabaseRateLimitStore, hashKey, MemoryRateLimitStore } from './rate-limit.store.js';

const RULE = { limit: 2, windowMs: 60_000 };

function databaseStore(result: { data: unknown; error: { message: string } | null }) {
  const calls: { name: string; args: unknown }[] = [];
  const client = {
    rpc(name: string, args?: unknown) {
      calls.push({ name, args });
      const response = Promise.resolve(result);
      return Object.assign(response, { single: () => response });
    },
  };
  const supabase = { adminClient: client } as unknown as SupabaseService;
  return { store: new DatabaseRateLimitStore(supabase), calls };
}

describe('rate-limit stores', () => {
  it('counts in memory when there is no database', async () => {
    const store = new MemoryRateLimitStore();
    const outcomes = [
      await store.hit('a', RULE),
      await store.hit('a', RULE),
      await store.hit('a', RULE),
    ];
    expect(outcomes.map(({ allowed }) => allowed)).toEqual([true, true, false]);
  });

  it('sends only a hash of the key to the database', async () => {
    const { store, calls } = databaseStore({
      data: { allowed: false, retry_after_seconds: 12 },
      error: null,
    });
    expect(await store.hit('search:203.0.113.9', RULE)).toEqual({
      allowed: false,
      retryAfterSeconds: 12,
    });
    expect(calls[0]).toEqual({
      name: 'rate_limit_hit',
      args: { p_key: hashKey('search:203.0.113.9'), p_limit: 2, p_window_ms: 60_000 },
    });
    expect(JSON.stringify(calls)).not.toContain('203.0.113.9');
    expect(hashKey('x')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('lets requests through when the database fails', async () => {
    const { store } = databaseStore({ data: null, error: { message: 'down' } });
    expect(await store.hit('a', RULE)).toEqual({ allowed: true, retryAfterSeconds: 0 });
  });

  it('lets requests through when the database client throws', async () => {
    const supabase = {
      get adminClient(): never {
        throw new Error('Supabase is not configured');
      },
    } as unknown as SupabaseService;
    const store = new DatabaseRateLimitStore(supabase);
    expect(await store.hit('a', RULE)).toEqual({ allowed: true, retryAfterSeconds: 0 });
    await expect(store.prune()).resolves.toBeUndefined();
  });
});
