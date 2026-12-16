import { NextResponse, type NextRequest } from 'next/server';
import { interviewHref, parseInterviewFilters } from '@/features/interview/listing-params';
import { getRandomInterviewSlug } from '@/features/interview/queries';

/**
 * Redirects to a random published question within the filters in the address. With no match,
 * or the API unavailable, it goes back to the filtered list, which explains what's wrong.
 */
export async function GET(request: NextRequest) {
  const filters = parseInterviewFilters(Object.fromEntries(request.nextUrl.searchParams));
  const slug = await getRandomInterviewSlug(filters);
  const target = slug
    ? `/interview-questions/${slug}`
    : `${interviewHref({ ...filters, page: 1 })}#questions`;
  const response = NextResponse.redirect(new URL(target, request.url), 307);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
