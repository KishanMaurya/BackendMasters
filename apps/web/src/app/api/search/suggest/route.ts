import { checkRateLimit, clientAddress } from '@/features/rate-limit/rate-limit';
import { getSuggestions } from '@/features/search/queries';

const MAX_QUERY_LENGTH = 100;

/** For the search dialog. The browser only ever talks to this site, never directly to the API. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, MAX_QUERY_LENGTH) ?? '';
  if (!query) return Response.json({ suggestions: [] });

  const { allowed, retryAfterSeconds } = await checkRateLimit(
    'search',
    clientAddress(request.headers),
  );
  if (!allowed) {
    return Response.json(
      { suggestions: [] },
      { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
    );
  }
  return Response.json({ suggestions: await getSuggestions(query) });
}
