import { CATEGORY_SLUGS, type CategorySlug } from '@backendmasters/shared';

/**
 * What a reader has marked complete, kept in their browser. No account needed. The shape is
 * versioned so it can later be merged into an account without guessing.
 */

export type ProgressKind = 'article' | 'problem' | 'question';

export interface ProgressEntry {
  track: CategorySlug;
  /** When it was marked complete, as an ISO date. */
  at: string;
}

export interface Progress {
  v: 1;
  items: Record<string, ProgressEntry>;
}

export const PROGRESS_STORAGE_KEY = 'bm-progress';
export const EMPTY_PROGRESS: Progress = { v: 1, items: {} };

/** Far more than anyone will finish, and still small in storage. */
const MAX_ITEMS = 5000;

export function progressKey(kind: ProgressKind, slug: string): string {
  return `${kind}:${slug}`;
}

function isEntry(value: unknown): value is ProgressEntry {
  if (typeof value !== 'object' || value === null) return false;
  const { track, at } = value as Record<string, unknown>;
  return (
    typeof track === 'string' &&
    (CATEGORY_SLUGS as readonly string[]).includes(track) &&
    typeof at === 'string'
  );
}

/** Reads stored progress, dropping anything malformed rather than failing. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return EMPTY_PROGRESS;
    const { v, items } = value as Record<string, unknown>;
    if (v !== 1 || typeof items !== 'object' || items === null) return EMPTY_PROGRESS;
    const valid = Object.entries(items).filter(([, entry]) => isEntry(entry));
    return { v: 1, items: Object.fromEntries(valid.slice(0, MAX_ITEMS)) };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function isComplete(progress: Progress, kind: ProgressKind, slug: string): boolean {
  return progressKey(kind, slug) in progress.items;
}

export function setComplete(
  progress: Progress,
  kind: ProgressKind,
  slug: string,
  track: CategorySlug,
  complete: boolean,
  now = new Date(),
): Progress {
  const key = progressKey(kind, slug);
  const items = { ...progress.items };
  if (complete) {
    if (Object.keys(items).length >= MAX_ITEMS && !(key in items)) return progress;
    items[key] = { track, at: now.toISOString() };
  } else {
    delete items[key];
  }
  return { v: 1, items };
}

/**
 * Completed items in a track, never more than what's published: something marked complete may
 * since have been taken down.
 */
export function completedInTrack(progress: Progress, track: CategorySlug, total: number): number {
  const done = Object.values(progress.items).filter((entry) => entry.track === track).length;
  return Math.min(done, total);
}

/** How many of these items are complete, such as the lessons of a module. */
export function completedOf(
  progress: Progress,
  kind: ProgressKind,
  slugs: readonly string[],
): number {
  return slugs.filter((slug) => isComplete(progress, kind, slug)).length;
}
