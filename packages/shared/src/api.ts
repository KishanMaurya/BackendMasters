/** Response contract shared by the API and its clients. See docs/ARCHITECTURE.md §5. */

export interface ResponseMeta {
  requestId: string;
  timestamp: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface ApiSuccess<T, M extends object = object> {
  data: T;
  meta: ResponseMeta & M;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiFailure {
  error: ApiErrorBody;
  meta: ResponseMeta;
}

export type ApiResponse<T, M extends object = object> = ApiSuccess<T, M> | ApiFailure;

export type DependencyStatus = 'ok' | 'not_configured' | 'unreachable';

export interface HealthStatus {
  status: 'ok' | 'degraded';
  version: string;
  uptimeSeconds: number;
  dependencies: {
    supabase: DependencyStatus;
  };
}

/** What the website asks the API to rate-limit, per reader. The API holds the limits. */
export const RATE_LIMIT_BUCKETS = [
  'search',
  'article-view',
  'article-feedback',
  'sign-in-address',
  'sign-in-account',
] as const;
export type RateLimitBucket = (typeof RATE_LIMIT_BUCKETS)[number];

export interface RateLimitCheck {
  bucket: RateLimitBucket;
  /** Who is acting: a client address, or a hash of an account's email. */
  key: string;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the next attempt is allowed. 0 when allowed. */
  retryAfterSeconds: number;
}

/** Header the website sends with the secret it shares with the API. */
export const INTERNAL_SECRET_HEADER = 'x-internal-secret';
