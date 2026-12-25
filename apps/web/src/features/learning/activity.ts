import type { Progress } from '../progress/progress';
import type { Study } from '../practice/study';
import type { Library } from './library';

/**
 * Streaks. A day counts when the reader finished something on it: an article, a problem, a
 * question, a roadmap step, a lab challenge, a quiz or a flashcard. Days are the reader's own calendar days.
 */

const DAY_MS = 86_400_000;

/** A calendar day as a whole number, so neighbours differ by 1 even when clocks change. */
export function dayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

/** How many things were finished on each day. */
export function activityByDay(
  progress: Progress,
  library: Library,
  /** Quizzes and flashcards, already counted by day. */
  studied: Study['days'],
): Map<number, number> {
  const days = new Map<number, number>();
  const dates = [
    ...Object.values(progress.items).map(({ at }) => at),
    ...Object.values(library.done),
  ];
  for (const at of dates) {
    const date = new Date(at);
    if (Number.isNaN(date.getTime())) continue;
    const day = dayNumber(date);
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  for (const [key, count] of Object.entries(studied)) {
    const day = Number(key);
    if (count > 0) days.set(day, (days.get(day) ?? 0) + count);
  }
  return days;
}

export interface Streak {
  current: number;
  longest: number;
  /** Whether today already counts. */
  today: boolean;
}

/** A streak survives until the end of the day after its last one, so there's time to continue. */
export function streakOf(days: ReadonlyMap<number, number>, now: Date): Streak {
  const today = dayNumber(now);
  let longest = 0;
  for (const day of days.keys()) {
    if (days.has(day - 1)) continue;
    let length = 1;
    while (days.has(day + length)) length += 1;
    longest = Math.max(longest, length);
  }
  let current = 0;
  const last = days.has(today) ? today : today - 1;
  while (days.has(last - current)) current += 1;
  return { current, longest, today: days.has(today) };
}

export interface ActivityDay {
  day: number;
  /** Such as "Thursday 25 December". */
  label: string;
  /** Such as "T". */
  initial: string;
  count: number;
}

/** The last days up to today, oldest first. */
export function recentDays(
  days: ReadonlyMap<number, number>,
  now: Date,
  length: number,
): ActivityDay[] {
  const today = dayNumber(now);
  return Array.from({ length }, (_, index) => {
    const day = today - (length - 1 - index);
    const date = new Date(day * DAY_MS);
    const format = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(date);
    return {
      day,
      label: format({ weekday: 'long', day: 'numeric', month: 'long' }),
      initial: format({ weekday: 'narrow' }),
      count: days.get(day) ?? 0,
    };
  });
}
