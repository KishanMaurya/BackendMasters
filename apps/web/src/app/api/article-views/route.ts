import { isLikelyBot, isValidSlug } from '@/features/articles/views';
import { checkRateLimit, clientAddress } from '@/features/rate-limit/rate-limit';
import { internalHeaders } from '@/lib/api/client';
import { env } from '@/lib/env';

const MAX_BODY_BYTES = 512;
const TIMEOUT_MS = 3000;

function readSlug(text: string): string | null {
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    const body: unknown = JSON.parse(text);
    const slug =
      typeof body === 'object' && body !== null ? (body as { slug?: unknown }).slug : null;
    return isValidSlug(slug) ? slug : null;
  } catch {
    return null;
  }
}

/**
 * Receives the view beacon from article pages and passes it to the API, which counts only
 * published articles. Always answers 204: a reader's page has nothing to do with the result.
 */
export async function POST(request: Request) {
  const slug = readSlug(await request.text());
  if (slug && !isLikelyBot(request.headers.get('user-agent'))) {
    const { allowed } = await checkRateLimit('article-view', clientAddress(request.headers));
    if (allowed) {
      await fetch(`${env.API_URL}/articles/${slug}/views`, {
        method: 'POST',
        headers: internalHeaders(),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }).catch(() => undefined);
    }
  }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
