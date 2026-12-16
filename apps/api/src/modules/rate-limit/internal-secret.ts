import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Whether a request carries the secret the website and API share. Never true without one set. */
export function hasInternalSecret(provided: unknown, expected: string | undefined): boolean {
  if (!expected || typeof provided !== 'string') return false;
  return timingSafeEqual(digest(provided), digest(expected));
}
