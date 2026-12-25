'use client';

import { useSyncExternalStore } from 'react';

/**
 * A value kept in this browser's localStorage and shared by every component that reads it.
 * `parse` must accept anything, because the stored text could be old, damaged or edited.
 */
export function createBrowserStore<T>(key: string, parse: (raw: string | null) => T) {
  const changeEvent = `${key}-change`;
  let cached: { raw: string | null; value: T } | undefined;

  /** The same object until storage changes, as useSyncExternalStore requires. */
  function read(): T {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      // Storage is blocked, so everything reads as empty.
    }
    if (!cached || cached.raw !== raw) cached = { raw, value: parse(raw) };
    return cached.value;
  }

  /** False when the browser refused, because storage is full or blocked. */
  function write(next: T): boolean {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      return false;
    }
    window.dispatchEvent(new Event(changeEvent));
    return true;
  }

  function subscribe(onChange: () => void): () => void {
    // "storage" covers other tabs; the custom event covers this one.
    window.addEventListener('storage', onChange);
    window.addEventListener(changeEvent, onChange);
    return () => {
      window.removeEventListener('storage', onChange);
      window.removeEventListener(changeEvent, onChange);
    };
  }

  /** Null on the server and during hydration, when what's stored isn't known yet. */
  function useValue(): T | null {
    return useSyncExternalStore(subscribe, read, () => null);
  }

  return { read, write, useValue };
}
