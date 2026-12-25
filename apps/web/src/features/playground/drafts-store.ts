'use client';

import { createBrowserStore } from '@/lib/browser-store';
import { DRAFTS_STORAGE_KEY, parseDrafts, withDraft } from './drafts';

const store = createBrowserStore(DRAFTS_STORAGE_KEY, parseDrafts);

export const readDraft = (key: string): string | undefined => store.read().code[key];

export function saveDraft(key: string, code: string | null): void {
  store.write(withDraft(store.read(), key, code));
}
