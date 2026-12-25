import type { ContentKind } from '@backendmasters/shared';

/**
 * What a reader has saved, opened, and ticked off on roadmaps, kept in their browser. Articles,
 * problems and questions they've completed are in features/progress. The shape is versioned so it
 * can later be merged into an account without guessing.
 */

export interface LibraryItem {
  kind: ContentKind;
  slug: string;
  title: string;
  /** When it was saved or opened, as an ISO date. */
  at: string;
}

export interface Library {
  v: 1;
  /** Newest first. */
  saved: LibraryItem[];
  /** Newest first. */
  recent: LibraryItem[];
  /** Roadmap steps, lab challenges and playground exercises, by key, with the date done. */
  done: Record<string, string>;
  /** The roadmap being followed. */
  roadmap: string | null;
}

export const LIBRARY_STORAGE_KEY = 'bm-library';
export const EMPTY_LIBRARY: Library = { v: 1, saved: [], recent: [], done: {}, roadmap: null };

export const LIBRARY_LIMITS = { saved: 500, recent: 12, done: 1000, title: 300 } as const;
const KINDS: readonly ContentKind[] = ['article', 'problem', 'question'];
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const stepKey = (id: string) => `step:${id}`;
export const labKey = (challenge: string) => `lab:${challenge}`;
export const exerciseKey = (id: string) => `code:${id}`;

const isDate = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

const isSame = (a: Pick<LibraryItem, 'kind' | 'slug'>, b: Pick<LibraryItem, 'kind' | 'slug'>) =>
  a.kind === b.kind && a.slug === b.slug;

function parseItems(value: unknown, limit: number): LibraryItem[] {
  if (!Array.isArray(value)) return [];
  const items: LibraryItem[] = [];
  for (const candidate of value as unknown[]) {
    if (typeof candidate !== 'object' || candidate === null) continue;
    const { kind, slug, title, at } = candidate as Record<string, unknown>;
    const known = KINDS.find((item) => item === kind);
    // The slug becomes a link, so nothing but a plain slug is accepted.
    if (!known || typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) continue;
    if (typeof title !== 'string' || !isDate(at)) continue;
    const item = { kind: known, slug, title: title.slice(0, LIBRARY_LIMITS.title), at };
    if (!items.some((other) => isSame(other, item))) items.push(item);
  }
  return items.slice(0, limit);
}

/** Reads a stored library, dropping anything malformed rather than failing. */
export function parseLibrary(raw: string | null): Library {
  if (!raw) return EMPTY_LIBRARY;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return EMPTY_LIBRARY;
    const { v, saved, recent, done, roadmap } = value as Record<string, unknown>;
    if (v !== 1) return EMPTY_LIBRARY;
    const entries =
      typeof done === 'object' && done !== null
        ? Object.entries(done).filter((entry): entry is [string, string] => isDate(entry[1]))
        : [];
    return {
      v: 1,
      saved: parseItems(saved, LIBRARY_LIMITS.saved),
      recent: parseItems(recent, LIBRARY_LIMITS.recent),
      done: Object.fromEntries(entries.slice(0, LIBRARY_LIMITS.done)),
      roadmap: typeof roadmap === 'string' && SLUG_PATTERN.test(roadmap) ? roadmap : null,
    };
  } catch {
    return EMPTY_LIBRARY;
  }
}

export function isSaved(library: Library, item: Pick<LibraryItem, 'kind' | 'slug'>): boolean {
  return library.saved.some((saved) => isSame(saved, item));
}

const without = (items: LibraryItem[], item: Pick<LibraryItem, 'kind' | 'slug'>) =>
  items.filter((other) => !isSame(other, item));

export function withItemSaved(library: Library, item: LibraryItem, saved: boolean): Library {
  const others = without(library.saved, item);
  return {
    ...library,
    saved: saved ? [item, ...others].slice(0, LIBRARY_LIMITS.saved) : others,
  };
}

/** Moves the item to the front, so each appears once. */
export function withViewed(library: Library, item: LibraryItem): Library {
  return {
    ...library,
    recent: [item, ...without(library.recent, item)].slice(0, LIBRARY_LIMITS.recent),
  };
}

/** Doing something twice keeps the first date. */
export function withDone(library: Library, key: string, done: boolean, now = new Date()): Library {
  const { [key]: existing, ...others } = library.done;
  if (!done) return { ...library, done: others };
  return { ...library, done: { ...others, [key]: existing ?? now.toISOString() } };
}

export function doneAmong(library: Library, keys: readonly string[]): number {
  return keys.filter((key) => key in library.done).length;
}
