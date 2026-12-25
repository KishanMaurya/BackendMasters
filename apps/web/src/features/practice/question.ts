import type { ExperienceLevel } from '@backendmasters/shared';

/**
 * One question, used both in quizzes and as a flashcard. It has to make sense without its options,
 * because a flashcard doesn't show them. Backticks mark code in any of the text.
 */
export interface QuestionText {
  /** Unique within its topic. Renaming one loses readers' flashcard progress for it. */
  id: string;
  ask: string;
  /** Shown under the question, as it is. */
  code?: string;
  answer: string;
  wrong: readonly [string, string, string];
  /** Why the answer is right, and ideally why the tempting one isn't. */
  why: string;
}

export type TopicQuestions = Record<ExperienceLevel, readonly QuestionText[]>;

export interface Question extends QuestionText {
  /** Unique everywhere, such as "kafka/offset". */
  key: string;
  topic: string;
  level: ExperienceLevel;
}

export type LevelFilter = ExperienceLevel | 'all';

export const LEVEL_NAMES: Record<LevelFilter, string> = {
  all: 'All levels',
  junior: 'Junior',
  mid: 'Mid',
  senior: 'Senior',
};

export function ofLevel(questions: readonly Question[], level: LevelFilter): readonly Question[] {
  return level === 'all' ? questions : questions.filter((question) => question.level === level);
}
