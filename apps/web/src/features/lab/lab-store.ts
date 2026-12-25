'use client';

import { createBrowserStore } from '@/lib/browser-store';
import type { Design } from './design';
import {
  LAB_STORAGE_KEY,
  parseLab,
  withDraft,
  withoutSaved,
  withSaved,
  type SavedDesign,
} from './saved';

const store = createBrowserStore(LAB_STORAGE_KEY, parseLab);

export const readLab = store.read;

const NONE: SavedDesign[] = [];

export function useSavedDesigns(): SavedDesign[] {
  return store.useValue()?.saved ?? NONE;
}

export function saveDraft(challenge: string, design: Design | null): void {
  store.write(withDraft(store.read(), challenge, design));
}

/** False when the browser wouldn't store it. */
export function saveDesign(name: string, challenge: string, design: Design): boolean {
  return store.write(withSaved(store.read(), { id: crypto.randomUUID(), name, challenge, design }));
}

export function deleteDesign(id: string): void {
  store.write(withoutSaved(store.read(), id));
}
