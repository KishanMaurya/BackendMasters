'use client';

import { useSyncExternalStore } from 'react';
import { createBrowserStore } from '@/lib/browser-store';
import { dayNumber } from '../learning/activity';
import {
  parseStudy,
  STUDY_STORAGE_KEY,
  withBookmark,
  withGrade,
  withQuiz,
  type Grade,
  type Score,
} from './study';

const store = createBrowserStore(STUDY_STORAGE_KEY, parseStudy);

/** Null on the server and during hydration, when nothing about the reader is known yet. */
export const useStudy = store.useValue;
export const readStudy = store.read;

export const today = () => dayNumber(new Date());

const never = () => () => {};
/** Null on the server, where it's the build's day rather than the reader's. */
export const useToday = (): number | null => useSyncExternalStore(never, today, () => null);

export function gradeCard(key: string, grade: Grade): void {
  store.write(withGrade(store.read(), key, grade, today()));
}

export function recordQuiz(score: Omit<Score, 'at'> | null, missed: readonly string[]): void {
  const stamped = score && { ...score, at: new Date().toISOString() };
  store.write(withQuiz(store.read(), stamped, missed, today()));
}

export function bookmarkCard(key: string, on: boolean): void {
  store.write(withBookmark(store.read(), key, on));
}
