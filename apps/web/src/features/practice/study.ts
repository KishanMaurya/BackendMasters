import type { LevelFilter, Question } from './question';

/**
 * Quiz scores and flashcards, kept in the reader's browser. Cards use a simple spaced repetition:
 * each time one is remembered, it waits longer before it comes back. Days are whole numbers from
 * dayNumber(), so they follow the reader's own calendar.
 */

export interface CardState {
  /** How many steps along INTERVALS the card has come. */
  step: number;
  /** The day it's next due. */
  due: number;
}

export interface Score {
  topic: string;
  level: LevelFilter;
  timed: boolean;
  right: number;
  total: number;
  /** ISO date. */
  at: string;
}

export interface Study {
  v: 1;
  cards: Record<string, CardState>;
  bookmarks: string[];
  /** Newest first. */
  scores: Score[];
  /** Quizzes finished and cards reviewed on each day, for the streak. */
  days: Record<string, number>;
}

/** "bm-practice" is taken: it's the interview bank's practice mode. */
export const STUDY_STORAGE_KEY = 'bm-study';
export const EMPTY_STUDY: Study = { v: 1, cards: {}, bookmarks: [], scores: [], days: {} };
export const STUDY_LIMITS = { cards: 2000, bookmarks: 500, scores: 200, days: 800 } as const;

/** Days until a card comes back, by step. */
export const INTERVALS = [0, 1, 3, 7, 14, 30, 60, 120] as const;
export const NEW_CARDS_PER_SESSION = 10;

const LAST_STEP = INTERVALS.length - 1;
const KEY_PATTERN = /^[a-z0-9-]+\/[a-z0-9-]+$/;
const TOPIC_PATTERN = /^[a-z0-9-]+$/;
const LEVELS: readonly LevelFilter[] = ['all', 'junior', 'mid', 'senior'];

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parseCards(value: unknown): Record<string, CardState> {
  if (!isRecord(value)) return {};
  const cards: [string, CardState][] = [];
  for (const [key, card] of Object.entries(value)) {
    if (!KEY_PATTERN.test(key) || !isRecord(card)) continue;
    const { step, due } = card;
    if (isCount(step) && step <= LAST_STEP && isCount(due)) cards.push([key, { step, due }]);
  }
  return Object.fromEntries(cards.slice(0, STUDY_LIMITS.cards));
}

function parseScores(value: unknown): Score[] {
  if (!Array.isArray(value)) return [];
  const scores: Score[] = [];
  for (const item of value as unknown[]) {
    if (!isRecord(item)) continue;
    const { topic, timed, right, total, at } = item;
    const level = LEVELS.find((name) => name === item.level);
    if (!level || typeof topic !== 'string' || !TOPIC_PATTERN.test(topic)) continue;
    if (!isCount(right) || !isCount(total) || total === 0 || right > total) continue;
    if (typeof at !== 'string' || Number.isNaN(Date.parse(at))) continue;
    scores.push({ topic, level, timed: timed === true, right, total, at });
  }
  return scores.slice(0, STUDY_LIMITS.scores);
}

/** The most recent days, when there are too many. */
function recentDaysOnly(days: Record<string, number>): Record<string, number> {
  const entries = Object.entries(days);
  if (entries.length <= STUDY_LIMITS.days) return days;
  return Object.fromEntries(
    entries.sort(([a], [b]) => Number(b) - Number(a)).slice(0, STUDY_LIMITS.days),
  );
}

/** Reads what's stored, dropping anything malformed rather than failing. */
export function parseStudy(raw: string | null): Study {
  if (!raw) return EMPTY_STUDY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || value.v !== 1) return EMPTY_STUDY;
    const { cards, bookmarks, scores, days } = value;
    return {
      v: 1,
      cards: parseCards(cards),
      bookmarks: Array.isArray(bookmarks)
        ? [
            ...new Set(
              (bookmarks as unknown[]).filter(
                (key): key is string => typeof key === 'string' && KEY_PATTERN.test(key),
              ),
            ),
          ].slice(0, STUDY_LIMITS.bookmarks)
        : [],
      scores: parseScores(scores),
      days: isRecord(days)
        ? recentDaysOnly(
            Object.fromEntries(
              Object.entries(days).filter(
                (entry): entry is [string, number] => /^\d+$/.test(entry[0]) && isCount(entry[1]),
              ),
            ),
          )
        : {},
    };
  } catch {
    return EMPTY_STUDY;
  }
}

const counted = (study: Study, today: number): Record<string, number> =>
  recentDaysOnly({ ...study.days, [today]: (study.days[today] ?? 0) + 1 });

export type Grade = 'again' | 'good' | 'easy';

/**
 * Where a grade takes a card. Remembering one before it's due changes nothing, so studying ahead
 * can't push a card months away in one afternoon.
 */
export function nextState(card: CardState | undefined, grade: Grade, today: number): CardState {
  if (grade === 'again') return { step: 0, due: today };
  if (card && card.due > today) return card;
  const step = Math.min((card?.step ?? 0) + (grade === 'easy' ? 2 : 1), LAST_STEP);
  return { step, due: today + (INTERVALS[step] ?? 0) };
}

export function withGrade(study: Study, key: string, grade: Grade, today: number): Study {
  return {
    ...study,
    cards: { ...study.cards, [key]: nextState(study.cards[key], grade, today) },
    days: counted(study, today),
  };
}

/** Missed questions become cards due today. `score` is null for a retry, which isn't a score. */
export function withQuiz(
  study: Study,
  score: Score | null,
  missed: readonly string[],
  today: number,
): Study {
  const cards = { ...study.cards };
  for (const key of missed) cards[key] = nextState(cards[key], 'again', today);
  return {
    ...study,
    cards,
    scores: score ? [score, ...study.scores].slice(0, STUDY_LIMITS.scores) : study.scores,
    days: counted(study, today),
  };
}

export function withBookmark(study: Study, key: string, on: boolean): Study {
  const others = study.bookmarks.filter((other) => other !== key);
  return {
    ...study,
    bookmarks: on ? [key, ...others].slice(0, STUDY_LIMITS.bookmarks) : others,
  };
}

export const isDue = (study: Study, key: string, today: number): boolean => {
  const card = study.cards[key];
  return card !== undefined && card.due <= today;
};

export const dueCount = (study: Study, today: number): number =>
  Object.values(study.cards).filter(({ due }) => due <= today).length;

/** What to go through now: due cards, longest overdue first, then a few new ones. */
export function sessionOf(study: Study, questions: readonly Question[], today: number): Question[] {
  const due = questions
    .filter(({ key }) => isDue(study, key, today))
    .sort((a, b) => (study.cards[a.key]?.due ?? 0) - (study.cards[b.key]?.due ?? 0));
  const fresh = questions.filter(({ key }) => !(key in study.cards));
  return [...due, ...fresh.slice(0, NEW_CARDS_PER_SESSION)];
}

/** When the next of these cards comes back, or null when none is waiting. */
export function nextDue(study: Study, questions: readonly Question[]): number | null {
  const days = questions.flatMap(({ key }) => study.cards[key]?.due ?? []);
  return days.length > 0 ? Math.min(...days) : null;
}

/** The best score, preferring the longer quiz when two are equal. */
export function bestScore(study: Study, topic: string): Score | null {
  return study.scores
    .filter((score) => score.topic === topic)
    .reduce<Score | null>((best, score) => {
      if (!best) return score;
      const difference = score.right / score.total - best.right / best.total;
      return difference > 0 || (difference === 0 && score.total > best.total) ? score : best;
    }, null);
}

export function hasStudied(study: Study): boolean {
  return Object.keys(study.days).length > 0 || study.bookmarks.length > 0;
}

/** Such as "tomorrow" or "in 7 days". */
export function dayLabel(due: number, today: number): string {
  const days = due - today;
  if (days <= 0) return 'today';
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}
