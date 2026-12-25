import type { Request } from 'express';

/**
 * Helpers for running on AWS Lambda behind the Lambda Web Adapter.
 *
 * The adapter turns each Lambda event into an HTTP request to this app and always sets
 * `x-amzn-request-context` itself, replacing any header of that name a caller sent. So on
 * Lambda, and only there, the header can be trusted.
 */

const CONTEXT_HEADER = 'x-amzn-request-context';

/** Lambda sets this in every function's environment. */
export function onLambda(): boolean {
  return Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
}

interface RequestContext {
  /** Function URLs and HTTP APIs. */
  http?: { sourceIp?: unknown };
  /** REST APIs. */
  identity?: { sourceIp?: unknown };
}

/** The adapter's context: an object for HTTP requests, null for other events. Undefined if absent. */
function readContext(request: Request): RequestContext | null | undefined {
  if (!onLambda()) return undefined;
  const raw = request.headers[CONTEXT_HEADER];
  if (typeof raw !== 'string') return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null) return null;
    return typeof parsed === 'object' ? (parsed as RequestContext) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The caller's address, for rate limits. On Lambda it's the address AWS saw the connection come
 * from. X-Forwarded-For isn't used there, because a Function URL passes on whatever the caller sent.
 */
export function callerAddress(request: Request): string {
  const context = readContext(request);
  const source = context?.http?.sourceIp ?? context?.identity?.sourceIp;
  if (typeof source === 'string' && source) return source;
  return request.ip ?? 'unknown';
}

/**
 * True for an event that isn't an HTTP request, such as the EventBridge schedule. The adapter
 * sends those to AWS_LWA_PASS_THROUGH_PATH with a null context. Anything arriving over HTTP has
 * a context object, so it can't pass for one.
 */
export function isLambdaEvent(request: Request): boolean {
  return readContext(request) === null;
}
