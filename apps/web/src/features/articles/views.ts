/**
 * Article view counting. One view per article per browser per day, sent after the page is seen.
 * Nothing about the reader is sent or stored: only that the article was read, and when.
 */

export const VIEWS_ENDPOINT = '/api/article-views';

const STORAGE_PREFIX = 'bm-viewed:';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 200;

/** Crawlers, link previews and automated browsers. Not exhaustive, but it catches the common ones. */
const BOT_PATTERN =
  /bot|crawl|spider|slurp|preview|fetch|monitor|headless|lighthouse|pagespeed|curl|wget|python|axios|node-fetch|go-http/i;

export function isValidSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(value);
}

export function isLikelyBot(userAgent: string | null): boolean {
  return !userAgent || BOT_PATTERN.test(userAgent);
}

/** The reader's local date, so "once a day" follows their day rather than the server's. */
export function localDay(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Storage can be missing or throw, for example with cookies blocked. */
type DayStore = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Whether this browser should count a view of the article today, remembering that it has.
 * Without storage it still counts, so a strict privacy setting doesn't hide real readers.
 */
export function claimView(slug: string, today: string, storage: DayStore | null): boolean {
  const key = STORAGE_PREFIX + slug;
  try {
    if (storage?.getItem(key) === today) return false;
    storage?.setItem(key, today);
  } catch {
    // Counting without dedupe beats not counting.
  }
  return true;
}
