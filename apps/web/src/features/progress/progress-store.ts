'use client';

import { useSyncExternalStore } from 'react';
import {
  EMPTY_PROGRESS,
  parseProgress,
  PROGRESS_STORAGE_KEY,
  setComplete,
  type Progress,
  type ProgressKind,
} from './progress';
import type { CategorySlug } from '@backendmasters/shared';

const CHANGE_EVENT = 'bm-progress-change';

let cachedRaw: string | null | undefined;
let cachedProgress: Progress = EMPTY_PROGRESS;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** The same object until storage changes, as useSyncExternalStore requires. */
function getSnapshot(): Progress {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedProgress = parseProgress(raw);
  }
  return cachedProgress;
}

function subscribe(onChange: () => void): () => void {
  // "storage" covers other tabs; the custom event covers this one.
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Null on the server and during hydration, when the reader's progress isn't known yet. */
export function useProgress(): Progress | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function markComplete(
  kind: ProgressKind,
  slug: string,
  track: CategorySlug,
  complete: boolean,
): void {
  const next = setComplete(getSnapshot(), kind, slug, track, complete);
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked. Nothing else to do: the button simply won't stick.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
