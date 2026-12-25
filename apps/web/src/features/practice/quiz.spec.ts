import { bankFor } from './bank';
import { buildQuiz, clock, gradeQuiz, shuffled } from './quiz';

/** Repeats the same sequence every time. */
function seeded(seed = 1) {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

describe('quizzes', () => {
  const questions = bankFor('kafka');

  it('asks different questions, each with all four options', () => {
    const quiz = buildQuiz(questions, 6, seeded());
    expect(new Set(quiz.map(({ question }) => question.key)).size).toBe(6);
    for (const { question, options } of quiz) {
      expect([...options].sort()).toEqual([question.answer, ...question.wrong].sort());
    }
  });

  it('puts the answer in every position over time', () => {
    const random = seeded();
    const positions = Array.from({ length: 40 }, () => buildQuiz(questions, 10, random))
      .flat()
      .map(({ question, options }) => options.indexOf(question.answer));
    for (const position of [0, 1, 2, 3]) {
      const share = positions.filter((item) => item === position).length / positions.length;
      expect(share).toBeGreaterThan(0.18);
      expect(share).toBeLessThan(0.32);
    }
  });

  it('marks right, wrong and unanswered questions', () => {
    const quiz = buildQuiz(questions, 3, seeded());
    const [first, second] = quiz;
    if (!first || !second) throw new Error('Expected three questions');
    const results = gradeQuiz(quiz, {
      [first.question.key]: first.question.answer,
      [second.question.key]: second.question.wrong[0],
    });
    expect(results.map(({ right }) => right)).toEqual([true, false, false]);
    expect(results[2]?.choice).toBeUndefined();
  });

  it('leaves the original order alone when shuffling', () => {
    const items = [1, 2, 3, 4];
    expect(shuffled(items, seeded()).sort()).toEqual([1, 2, 3, 4]);
    expect(items).toEqual([1, 2, 3, 4]);
  });

  it('shows time left as minutes and seconds', () => {
    expect([600, 65, 9.2, 0, -3].map(clock)).toEqual(['10:00', '1:05', '0:10', '0:00', '0:00']);
  });
});
