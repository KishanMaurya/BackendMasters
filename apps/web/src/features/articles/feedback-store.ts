import { createBrowserStore } from '@/lib/browser-store';
import { FEEDBACK_STORAGE_KEY, parseAnswered, withAnswered } from './feedback';

const store = createBrowserStore(FEEDBACK_STORAGE_KEY, parseAnswered);

/** Null until the page has hydrated. */
export const useAnswered = store.useValue;
export const rememberAnswer = (slug: string) => store.write(withAnswered(store.read(), slug));
