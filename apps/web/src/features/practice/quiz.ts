import type { Question } from './question';

/** Timed quizzes allow this long for each question, as one total for the whole quiz. */
export const SECONDS_PER_QUESTION = 60;

export interface QuizItem {
  question: Question;
  /** The answer and the wrong ones, shuffled. */
  options: readonly string[];
}

export interface QuizResult {
  item: QuizItem;
  /** Undefined when it wasn't answered. */
  choice: string | undefined;
  right: boolean;
}

export type Random = () => number;

export function shuffled<T>(items: readonly T[], random: Random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

export function buildQuiz(
  questions: readonly Question[],
  length: number,
  random: Random = Math.random,
): QuizItem[] {
  return shuffled(questions, random)
    .slice(0, length)
    .map((question) => ({
      question,
      options: shuffled([question.answer, ...question.wrong], random),
    }));
}

/** Choices are by question key, so they don't depend on the order. */
export type Choices = Readonly<Record<string, string>>;

export function gradeQuiz(items: readonly QuizItem[], choices: Choices): QuizResult[] {
  return items.map((item) => {
    const choice = choices[item.question.key];
    return { item, choice, right: choice === item.question.answer };
  });
}

/** Such as "9:05". */
export function clock(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
