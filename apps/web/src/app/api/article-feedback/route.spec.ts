import { POST } from './route';

vi.mock('@/lib/env', () => ({
  env: {
    API_URL: 'http://api.test/api/v1',
    REVALIDATE_SECRET: 'shared-secret-0123456789abcdef0123',
  },
}));
const limits = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  clientAddress: vi.fn(() => '203.0.113.7'),
}));
vi.mock('@/features/rate-limit/rate-limit', () => limits);

const BROWSER =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36';

const send = (body: object, headers: Record<string, string> = {}) =>
  POST(
    new Request('http://site.test/api/article-feedback', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'user-agent': BROWSER, 'content-type': 'application/json', ...headers },
    }),
  );

describe('POST /api/article-feedback', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    limits.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes an answer to the API, without the slug in the body', async () => {
    expect((await send({ slug: 'a', helpful: false, reason: 'unclear' })).status).toBe(204);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://api.test/api/v1/articles/a/feedback');
    expect(init.body).toBe('{"helpful":false,"reason":"unclear"}');
    expect(init.headers).toMatchObject({
      'x-internal-secret': 'shared-secret-0123456789abcdef0123',
    });
    expect(limits.checkRateLimit).toHaveBeenCalledWith('article-feedback', '203.0.113.7');
  });

  it('refuses junk, bots and forms posted from other sites, without calling the API', async () => {
    expect((await send({ slug: 'a' })).status).toBe(400);
    expect((await send({ slug: 'a', helpful: true }, { 'user-agent': 'curl/8' })).status).toBe(403);
    expect(
      (await send({ slug: 'a', helpful: true }, { 'content-type': 'text/plain' })).status,
    ).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says so when the reader has sent too many', async () => {
    limits.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 90 });
    const response = await send({ slug: 'a', helpful: true });
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('90');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never claims an answer was saved when it was not', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));
    expect((await send({ slug: 'a', helpful: true })).status).toBe(404);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }));
    expect((await send({ slug: 'a', helpful: true })).status).toBe(502);
    fetchMock.mockRejectedValueOnce(new Error('down'));
    expect((await send({ slug: 'a', helpful: true })).status).toBe(502);
  });
});
