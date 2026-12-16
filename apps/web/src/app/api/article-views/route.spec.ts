import { POST } from './route';

vi.mock('@/lib/env', () => ({ env: { API_URL: 'http://api.test/api/v1' } }));

const BROWSER =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36';

const beacon = (body: string, userAgent: string | null = BROWSER) =>
  new Request('http://site.test/api/article-views', {
    method: 'POST',
    body,
    headers: userAgent ? { 'user-agent': userAgent } : {},
  });

describe('POST /api/article-views', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("passes a reader's view to the API", async () => {
    const response = await POST(beacon(JSON.stringify({ slug: 'cache-stampede-explained' })));
    expect(response.status).toBe(204);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'http://api.test/api/v1/articles/cache-stampede-explained/views',
    );
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'POST' });
  });

  it('ignores bots, bad slugs and junk, still answering 204', async () => {
    const ignored = [
      beacon(JSON.stringify({ slug: 'a' }), 'Googlebot/2.1'),
      beacon(JSON.stringify({ slug: 'a' }), null),
      beacon(JSON.stringify({ slug: '../admin' })),
      beacon('not json'),
      beacon(JSON.stringify({ slug: 'a', padding: 'x'.repeat(600) })),
    ];
    for (const request of ignored) expect((await POST(request)).status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 204 even when the API is down', async () => {
    fetchMock.mockRejectedValue(new Error('down'));
    const response = await POST(beacon(JSON.stringify({ slug: 'a' })));
    expect(response.status).toBe(204);
  });
});
