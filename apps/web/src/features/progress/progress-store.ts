'use client';

import type { CategorySlug } from '@backendmasters/shared';
import { createBrowserStore } from '@/lib/browser-store';
import { parseProgress, PROGRESS_STORAGE_KEY, setComplete, type ProgressKind } from './progress';

const store = createBrowserStore(PROGRESS_STORAGE_KEY, parseProgress);

/** Null on the server and during hydration, when the reader's progress isn't known yet. */
export const useProgress = store.useValue;

export function markComplete(
  kind: ProgressKind,
  slug: string,
  track: CategorySlug,
  complete: boolean,
): void {
  // If storage is full or blocked, the button simply won't stick.
  store.write(setComplete(store.read(), kind, slug, track, complete));
}
