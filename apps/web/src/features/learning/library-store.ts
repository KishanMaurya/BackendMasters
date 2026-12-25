'use client';

import { createBrowserStore } from '@/lib/browser-store';
import {
  LIBRARY_STORAGE_KEY,
  parseLibrary,
  withDone,
  withItemSaved,
  withViewed,
  type LibraryItem,
} from './library';

const store = createBrowserStore(LIBRARY_STORAGE_KEY, parseLibrary);

/** Null on the server and during hydration, when the reader's library isn't known yet. */
export const useLibrary = store.useValue;

type Item = Omit<LibraryItem, 'at'>;
const stamped = (item: Item): LibraryItem => ({ ...item, at: new Date().toISOString() });

export function saveItem(item: Item, saved: boolean): void {
  store.write(withItemSaved(store.read(), stamped(item), saved));
}

export function rememberView(item: Item): void {
  store.write(withViewed(store.read(), stamped(item)));
}

export function clearRecent(): void {
  store.write({ ...store.read(), recent: [] });
}

export function markDone(key: string, done: boolean): void {
  store.write(withDone(store.read(), key, done));
}

export function followRoadmap(slug: string | null): void {
  store.write({ ...store.read(), roadmap: slug });
}
