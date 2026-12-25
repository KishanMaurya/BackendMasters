import { RUN_LIMITS } from './protocol';

/** Code a reader has changed, kept in their browser by program and language. */
export interface Drafts {
  v: 1;
  /** Oldest change first. */
  code: Record<string, string>;
}

export const DRAFTS_STORAGE_KEY = 'bm-playground';
export const EMPTY_DRAFTS: Drafts = { v: 1, code: {} };
export const MAX_DRAFTS = 60;

/** Reads stored drafts, dropping anything malformed rather than failing. */
export function parseDrafts(raw: string | null): Drafts {
  if (!raw) return EMPTY_DRAFTS;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return EMPTY_DRAFTS;
    const { v, code } = value as Record<string, unknown>;
    if (v !== 1 || typeof code !== 'object' || code === null) return EMPTY_DRAFTS;
    const drafts = Object.entries(code).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === 'string' && entry[1].length <= RUN_LIMITS.sourceLength,
    );
    return { v: 1, code: Object.fromEntries(drafts.slice(-MAX_DRAFTS)) };
  } catch {
    return EMPTY_DRAFTS;
  }
}

/** Null forgets the draft, which puts the program back to how it started. */
export function withDraft(drafts: Drafts, key: string, code: string | null): Drafts {
  const { [key]: _, ...others } = drafts.code;
  if (code === null || code.length > RUN_LIMITS.sourceLength) return { v: 1, code: others };
  const entries = [...Object.entries(others), [key, code] as const];
  return { v: 1, code: Object.fromEntries(entries.slice(-MAX_DRAFTS)) };
}
