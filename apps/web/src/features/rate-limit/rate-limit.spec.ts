import { accountKey, checkRateLimit, clientAddress } from './rate-limit';

vi.mock('server-only', () => ({}));
const env = vi.hoisted(() => ({
  API_URL: 'http://api.test/api/v1',
  REVALIDATE_SECRET: 'shared-secret-0123456789abcdef0123' as string | undefined,
}));
vi.mock('@/lib/env', () => ({ env }));

describe('clientAddress', () => {
  it('prefers the address the host sets, then the first forwarded one', () => {
    expect(clientAddress(new Headers({ 'x-real-ip': '203.0.113.7' }))).toBe('203.0.113.7');
    expect(clientAddress(new Headers({ 'x-forwarded-for': '198.51.100.2, 10.0.0.1' }))).toBe(
      '198.51.100.2',
    );
    expect(clientAddress(new Headers())).toBe('local');
  });
});

describe('accountKey', () => {
  it('hashes, ignoring case and spaces, so emails are never sent', () => {
    const key = accountKey(' Admin@Example.com ');
    expect(key).toBe(accountKey('admin@example.com'));
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain('example');
  });
});

describe('checkRateLimit', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    env.REVALIDATE_SECRET = 'shared-secret-0123456789abcdef0123';
  });

  it("asks the API with the site's secret and returns its answer", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        Response.json({ data: { allowed: false, retryAfterSeconds: 30 }, meta: {} }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(checkRateLimit('search', '203.0.113.7')).resolves.toEqual({
      allowed: false,
      retryAfterSeconds: 30,
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://api.test/api/v1/internal/rate-limit');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ bucket: 'search', key: '203.0.113.7' });
    expect(init.headers).toMatchObject({ 'x-internal-secret': env.REVALIDATE_SECRET });
  });

  it('lets the request through when the API is down or no secret is set', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    await expect(checkRateLimit('search', 'a')).resolves.toEqual({
      allowed: true,
      retryAfterSeconds: 0,
    });

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    env.REVALIDATE_SECRET = undefined;
    await expect(checkRateLimit('search', 'a')).resolves.toMatchObject({ allowed: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
