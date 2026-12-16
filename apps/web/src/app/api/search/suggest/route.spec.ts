import { GET } from './route';

const limits = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  clientAddress: vi.fn(() => '203.0.113.7'),
}));
vi.mock('@/features/rate-limit/rate-limit', () => limits);
vi.mock('@/features/search/queries', () => ({
  getSuggestions: vi.fn().mockResolvedValue([{ title: 'Event loop' }]),
}));

const get = (q: string) => GET(new Request(`http://site.test/api/search/suggest?q=${q}`));

describe('GET /api/search/suggest', () => {
  it('suggests while the reader is within the limit', async () => {
    limits.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    const response = await get('event');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ suggestions: [{ title: 'Event loop' }] });
    expect(limits.checkRateLimit).toHaveBeenCalledWith('search', '203.0.113.7');
  });

  it('answers 429 with Retry-After once they are over it', async () => {
    limits.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 42 });
    const response = await get('event');
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('42');
    expect(await response.json()).toEqual({ suggestions: [] });
  });

  it("doesn't count an empty query", async () => {
    limits.checkRateLimit.mockClear();
    expect(await (await get('')).json()).toEqual({ suggestions: [] });
    expect(limits.checkRateLimit).not.toHaveBeenCalled();
  });
});
