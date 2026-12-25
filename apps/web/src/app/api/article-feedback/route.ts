import { parseFeedback } from '@/features/articles/feedback';
import { isLikelyBot } from '@/features/articles/views';
import { checkRateLimit, clientAddress } from '@/features/rate-limit/rate-limit';
import { internalHeaders } from '@/lib/api/client';
import { env } from '@/lib/env';

const TIMEOUT_MS = 5000;

const answer = (status: number, headers?: Record<string, string>) =>
  new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

/** Passes a reader's answer to the API. Unlike a view, the reader is told whether it worked. */
export async function POST(request: Request) {
  // Another site's page can't send JSON here without the browser asking us first.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return answer(415);
  const feedback = parseFeedback(await request.text());
  if (!feedback) return answer(400);
  if (isLikelyBot(request.headers.get('user-agent'))) return answer(403);

  const limit = await checkRateLimit('article-feedback', clientAddress(request.headers));
  if (!limit.allowed) return answer(429, { 'Retry-After': String(limit.retryAfterSeconds) });

  const { slug, ...body } = feedback;
  const status = await fetch(`${env.API_URL}/articles/${slug}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...internalHeaders() },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).then(
    (response) => response.status,
    () => 502,
  );
  if (status === 204 || status === 404) return answer(status);
  return answer(502);
}
