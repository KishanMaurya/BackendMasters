import { EXPERIENCE_LEVELS } from '@backendmasters/shared';
import { CATEGORIES } from '../catalog/categories';
import { CHALLENGES } from '../lab/challenges';
import { EXAMPLES } from '../playground/content';
import { allQuestions, bankFor } from './bank';
import { TOPICS, type PracticeTopic } from './topics';

const questions = allQuestions();
const texts = questions.flatMap(({ key, ask, answer, wrong, why }) =>
  [ask, answer, ...wrong, why].map((text) => ({ key, text })),
);

describe('the question bank', () => {
  it('has enough in every topic, at every level', () => {
    for (const { slug } of TOPICS) {
      const bank = bankFor(slug);
      expect(bank.length, slug).toBeGreaterThanOrEqual(10);
      for (const level of EXPERIENCE_LEVELS) {
        const count = bank.filter((question) => question.level === level).length;
        expect(count, `${slug} ${level}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('gives every question a key that can be stored', () => {
    expect(new Set(questions.map(({ key }) => key)).size).toBe(questions.length);
    for (const { key } of questions) expect(key).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/);
  });

  it('gives every question four different options', () => {
    for (const { key, answer, wrong } of questions)
      expect(new Set([answer, ...wrong].map((text) => text.toLowerCase())).size, key).toBe(4);
  });

  it('asks questions that make sense on a flashcard, without the options', () => {
    for (const { key, ask } of questions) {
      expect(ask, key).not.toMatch(/of these|of the following|\b(below|above)\b(?! it)|options/i);
      expect(ask, key).toMatch(/[?]$/);
      // The full list shows questions without their code.
      expect(ask, key).not.toBe('What does this print?');
    }
  });

  it('explains without pointing at an option by position', () => {
    for (const { key, why } of questions)
      expect(why, key).not.toMatch(/\b(first|second|third|last) (option|answer)|option [a-d]\b/i);
  });

  it('closes every backtick, so code is marked properly', () => {
    for (const { key, text } of texts)
      expect((text.match(/`/g) ?? []).length % 2, `${key}: ${text}`).toBe(0);
  });

  it("doesn't give the answer away by its length", () => {
    const longest = questions.filter(({ answer, wrong }) =>
      wrong.every((text) => text.length < answer.length),
    );
    const shortest = questions.filter(({ answer, wrong }) =>
      wrong.every((text) => text.length > answer.length),
    );
    // One in four would be chance. A reader who always picks by length should do badly.
    expect(longest.length / questions.length).toBeLessThan(0.33);
    expect(shortest.length / questions.length).toBeLessThan(0.33);
  });
});

describe('topics', () => {
  it('only point at things that exist', () => {
    const labs = CHALLENGES.map(({ id }) => `/lab#${id}`);
    const examples = EXAMPLES.map(({ id }) => `/playground#${id}`);
    const known = ['/lab', '/playground', ...labs, ...examples];
    for (const { tryIt } of TOPICS as readonly PracticeTopic[])
      if (tryIt) expect(known).toContain(tryIt.href);
  });

  it('use topic names the catalogue knows, or the technology itself', () => {
    const catalogue = new Set(CATEGORIES.flatMap(({ topics }) => [...topics]).map(String));
    for (const { slug, tags, technology } of TOPICS as readonly PracticeTopic[])
      for (const tag of tags)
        expect(catalogue.has(tag) || tag === technology, `${slug}: ${tag}`).toBe(true);
  });
});
