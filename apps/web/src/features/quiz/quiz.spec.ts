import { findQuizError, parseQuiz } from '@backendmasters/shared';

const VALID = [
  'Which strategy copes best',
  'when some requests are slow?',
  '- Round robin',
  '- [x] Least connections',
  '* [ ] Random',
  '> Least connections sends new work',
  '> to the least busy server.',
].join('\n');

describe('parseQuiz', () => {
  it('reads the question, options, answer and explanation', () => {
    expect(parseQuiz(VALID)).toEqual({
      ok: true,
      quiz: {
        question: 'Which strategy copes best when some requests are slow?',
        options: ['Round robin', 'Least connections', 'Random'],
        answer: 1,
        explanation: 'Least connections sends new work to the least busy server.',
      },
    });
  });

  it.each([
    ['', 'Start with the question.'],
    ['Q?\n- [x] Only one\n> Why', 'Give between 2 and 6 options'],
    ['Q?\n- A\n- B\n> Why', 'Mark exactly one option'],
    ['Q?\n- [x] A\n- [x] B\n> Why', 'Mark exactly one option'],
    ['Q?\n- [x] A\n- B', 'Explain the answer'],
    ['Q?\n- [x] A\n> Why\n- B', 'Put the options before the explanation.'],
    ['Q?\n- [x] A\n- B\nstray text\n> Why', "isn't an option or explanation"],
    ['Q?\n- [x] A\n- \n> Why', 'An option is empty.'],
    ['Q?\n- [x] A\n- [ ]\n> Why', 'An option is empty.'],
    [`${'x'.repeat(501)}\n- [x] A\n- B\n> Why`, 'Keep the question under 500'],
  ])('explains what is wrong with %j', (source, message) => {
    const result = parseQuiz(source);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain(message);
  });
});

describe('findQuizError', () => {
  it('names the first broken quiz in an article', () => {
    const good = '```quiz\nQ?\n- [x] A\n- B\n> Why\n```';
    const bad = '```quiz\nQ?\n- A\n- B\n> Why\n```';
    expect(findQuizError(`Intro\n\n${good}\n\nMore\n\n${good}`)).toBeNull();
    expect(findQuizError(`${good}\n\n${bad}`)).toMatch(/^Quiz 2: Mark exactly one/);
    expect(findQuizError('No quizzes here.')).toBeNull();
  });
});
