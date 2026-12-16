import { claimView, isLikelyBot, isValidSlug, localDay } from './views';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

describe('claimView', () => {
  it('counts once per article per day', () => {
    const storage = memoryStorage();
    expect(claimView('a', '2026-12-16', storage)).toBe(true);
    expect(claimView('a', '2026-12-16', storage)).toBe(false);
    expect(claimView('b', '2026-12-16', storage)).toBe(true);
    expect(claimView('a', '2026-12-17', storage)).toBe(true);
  });

  it('still counts when storage is missing or refuses', () => {
    expect(claimView('a', '2026-12-16', null)).toBe(true);
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => undefined,
    };
    expect(claimView('a', '2026-12-16', throwing)).toBe(true);
  });
});

describe('localDay', () => {
  it('uses the local calendar date', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('isLikelyBot', () => {
  it('flags crawlers, scripts and a missing user agent', () => {
    expect(isLikelyBot('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isLikelyBot('Mozilla/5.0 HeadlessChrome/140.0')).toBe(true);
    expect(isLikelyBot('curl/8.7.1')).toBe(true);
    expect(isLikelyBot(null)).toBe(true);
  });

  it('lets ordinary browsers through', () => {
    expect(
      isLikelyBot(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36',
      ),
    ).toBe(false);
  });
});

describe('isValidSlug', () => {
  it('accepts article slugs only', () => {
    expect(isValidSlug('cache-stampede-explained')).toBe(true);
    expect(isValidSlug('../admin')).toBe(false);
    expect(isValidSlug('Upper')).toBe(false);
    expect(isValidSlug(42)).toBe(false);
    expect(isValidSlug('a'.repeat(201))).toBe(false);
  });
});
