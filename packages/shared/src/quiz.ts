/**
 * Quiz blocks in article Markdown. An author writes:
 *
 * ```quiz
 * Which strategy copes best when some requests are much slower than others?
 * - Round robin
 * - [x] Least connections
 * - Random
 * > Least connections sends new work to the server with the fewest requests in flight.
 * ```
 *
 * The question comes first, then the options, one marked `[x]`, then the explanation after `>`.
 */

export interface Quiz {
  question: string;
  options: string[];
  /** Index into options. */
  answer: number;
  explanation: string;
}

export type QuizParse = { ok: true; quiz: Quiz } | { ok: false; error: string };

export const QUIZ_LIMITS = {
  question: 500,
  option: 200,
  explanation: 1000,
  minOptions: 2,
  maxOptions: 6,
} as const;

const OPTION = /^[-*](?:\s+(?:\[( |x|X)\](?:\s+|$))?(.*))?$/;
const EXPLANATION = /^>\s?(.*)$/;

export function parseQuiz(source: string): QuizParse {
  const question: string[] = [];
  const options: { text: string; correct: boolean }[] = [];
  const explanation: string[] = [];

  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (!line) continue;

    const option = OPTION.exec(line);
    const note = EXPLANATION.exec(line);
    if (note) {
      explanation.push(note[1] ?? '');
    } else if (option) {
      if (explanation.length > 0) return fail('Put the options before the explanation.');
      options.push({ text: (option[2] ?? '').trim(), correct: option[1]?.toLowerCase() === 'x' });
    } else {
      if (options.length > 0 || explanation.length > 0) {
        return fail(`"${clip(line)}" isn't an option or explanation. Start options with "- ".`);
      }
      question.push(line);
    }
  }

  const text = question.join(' ');
  const answers = options.flatMap((option, index) => (option.correct ? [index] : []));
  const why = explanation.join(' ').trim();

  if (!text) return fail('Start with the question.');
  if (text.length > QUIZ_LIMITS.question) {
    return fail(`Keep the question under ${QUIZ_LIMITS.question} characters.`);
  }
  if (options.length < QUIZ_LIMITS.minOptions || options.length > QUIZ_LIMITS.maxOptions) {
    return fail(
      `Give between ${QUIZ_LIMITS.minOptions} and ${QUIZ_LIMITS.maxOptions} options, each starting with "- ".`,
    );
  }
  if (options.some((option) => !option.text)) return fail('An option is empty.');
  if (options.some((option) => option.text.length > QUIZ_LIMITS.option)) {
    return fail(`Keep each option under ${QUIZ_LIMITS.option} characters.`);
  }
  if (answers.length !== 1) return fail('Mark exactly one option as correct with "- [x]".');
  if (!why) return fail('Explain the answer on a line starting with ">".');
  if (why.length > QUIZ_LIMITS.explanation) {
    return fail(`Keep the explanation under ${QUIZ_LIMITS.explanation} characters.`);
  }

  return {
    ok: true,
    quiz: {
      question: text,
      options: options.map((option) => option.text),
      answer: answers[0] as number,
      explanation: why,
    },
  };
}

/** The first problem with any quiz block in an article, for the editor and the API. */
export function findQuizError(markdown: string): string | null {
  const blocks = markdown.matchAll(/^(`{3,}|~{3,})quiz[^\S\n]*\n([\s\S]*?)^\1[^\S\n]*$/gm);
  let index = 0;
  for (const block of blocks) {
    index += 1;
    const result = parseQuiz(block[2] ?? '');
    if (!result.ok) return `Quiz ${index}: ${result.error}`;
  }
  return null;
}

function fail(error: string): QuizParse {
  return { ok: false, error };
}

function clip(text: string): string {
  return text.length > 40 ? `${text.slice(0, 40)}…` : text;
}
