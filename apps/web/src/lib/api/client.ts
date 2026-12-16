import { INTERNAL_SECRET_HEADER, type ApiFailure, type ApiSuccess } from '@backendmasters/shared';
import { env } from '@/lib/env';

const REQUEST_TIMEOUT_MS = 5000;

/**
 * Proves a request comes from this site, using the secret it shares with the API. The API then
 * leaves it out of the per-address limit for direct callers, since every reader's request
 * reaches the API from this site's servers, and limits readers through `checkRateLimit` instead.
 */
export function internalHeaders(): Record<string, string> {
  return env.REVALIDATE_SECRET ? { [INTERNAL_SECRET_HEADER]: env.REVALIDATE_SECRET } : {};
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The single HTTP entry point to the BackendMasters API. Feature code calls this, never fetch(). */
export async function apiFetch<T, M extends object = object>(
  path: string,
  init?: RequestInit,
): Promise<ApiSuccess<T, M>> {
  const response = await fetch(`${env.API_URL}${path}`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...init,
    headers: { Accept: 'application/json', ...internalHeaders(), ...init?.headers },
  });

  const body = (await response.json().catch(() => null)) as ApiSuccess<T, M> | ApiFailure | null;

  if (!response.ok || body === null || 'error' in body) {
    const failure = body !== null && 'error' in body ? body.error : undefined;
    throw new ApiError(
      response.status,
      failure?.code ?? 'INVALID_RESPONSE',
      failure?.message ?? `Unexpected response from ${path}`,
      failure?.details,
    );
  }

  return body;
}
