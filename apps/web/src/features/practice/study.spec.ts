import type { Question } from './question';
import {
  bestScore,
  dayLabel,
  EMPTY_STUDY,
  INTERVALS,
  NEW_CARDS_PER_SESSION,
  nextDue,
  nextState,
  parseStudy,
  sessionOf,
  STUDY_LIMITS,
  withBookmark,
  withGrade,
  withQuiz,
  type Score,
  type Study,
} from './study';

const TODAY = 20_812;
const question = (id: string): Question => ({
  id,
  key: `kafka/${id}`,
  topic: 'kafka',
  level: 'junior',
  ask: '?',
  answer: 'yes',
  wrong: ['a', 'b', 'c'],
  why: 'because',
});
const score = (right: number, total: number): Score => ({
  topic: 'kafka',
  level: 'all',
  timed: false,
  right,
  total,
  at: '2026-12-25T10:00:00.000Z',
});

describe('spaced repetition', () => {
  it('waits longer each time a card is remembered', () => {
    let study: Study = EMPTY_STUDY;
    let day = TODAY;
    const waits: number[] = [];
    for (let i = 0; i < 9; i += 1) {
      study = withGrade(study, 'kafka/a', 'good', day);
      const due = study.cards['kafka/a']?.due ?? 0;
      waits.push(due - day);
      day = due;
    }
    expect(waits).toEqual([1, 3, 7, 14, 30, 60, 120, 120, 120]);
  });

  it('starts a forgotten card again today', () => {
    expect(nextState({ step: 5, due: TODAY - 2 }, 'again', TODAY)).toEqual({ step: 0, due: TODAY });
  });

  it('skips a step when a card is easy', () => {
    expect(nextState(undefined, 'easy', TODAY)).toEqual({ step: 2, due: TODAY + INTERVALS[2] });
  });

  it("doesn't push a card further away when it's studied early", () => {
    const card = { step: 3, due: TODAY + 5 };
    expect(nextState(card, 'good', TODAY)).toBe(card);
    expect(nextState(card, 'easy', TODAY)).toBe(card);
    expect(nextState(card, 'again', TODAY)).toEqual({ step: 0, due: TODAY });
  });

  it('shows overdue cards first, then a few new ones', () => {
    const questions = Array.from({ length: 20 }, (_, index) => question(`q${index}`));
    const study: Study = {
      ...EMPTY_STUDY,
      cards: {
        'kafka/q3': { step: 1, due: TODAY },
        'kafka/q7': { step: 2, due: TODAY - 4 },
        'kafka/q9': { step: 2, due: TODAY + 1 },
      },
    };
    const session = sessionOf(study, questions, TODAY).map(({ id }) => id);
    expect(session.slice(0, 3)).toEqual(['q7', 'q3', 'q0']);
    expect(session).not.toContain('q9');
    expect(session).toHaveLength(2 + NEW_CARDS_PER_SESSION);
    expect(nextDue(study, [question('q9')])).toBe(TODAY + 1);
    expect(nextDue(study, [question('q0')])).toBeNull();
  });

  it('says when a card comes back', () => {
    expect([0, 1, 7].map((days) => dayLabel(TODAY + days, TODAY))).toEqual([
      'today',
      'tomorrow',
      'in 7 days',
    ]);
  });
});

describe('quizzes', () => {
  it('turns missed questions into cards due today, even ones known before', () => {
    const before = withGrade(EMPTY_STUDY, 'kafka/a', 'easy', TODAY - 1);
    const after = withQuiz(before, score(8, 10), ['kafka/a', 'kafka/b'], TODAY);
    expect(after.cards['kafka/a']).toEqual({ step: 0, due: TODAY });
    expect(after.cards['kafka/b']).toEqual({ step: 0, due: TODAY });
    expect(after.scores).toHaveLength(1);
    expect(after.days).toEqual({ [TODAY - 1]: 1, [TODAY]: 1 });
  });

  it("doesn't count a retry as a score", () => {
    expect(withQuiz(EMPTY_STUDY, null, [], TODAY).scores).toEqual([]);
  });

  it('finds the best score, preferring the longer quiz', () => {
    const study = { ...EMPTY_STUDY, scores: [score(3, 3), score(9, 10), score(10, 10)] };
    expect(bestScore(study, 'kafka')).toMatchObject({ right: 10, total: 10 });
    expect(bestScore(study, 'redis')).toBeNull();
  });
});

describe('parseStudy', () => {
  it('reads back what was written', () => {
    let study = withQuiz(EMPTY_STUDY, score(8, 10), ['kafka/a'], TODAY);
    study = withBookmark(study, 'kafka/b', true);
    expect(parseStudy(JSON.stringify(study))).toEqual(study);
    expect(withBookmark(study, 'kafka/b', false).bookmarks).toEqual([]);
  });

  it.each([null, '', 'on', '[]', '{"v":2}', '{"v":1,"cards":[],"scores":{},"days":4}'])(
    'treats %j as empty',
    (raw) => expect(parseStudy(raw)).toEqual(EMPTY_STUDY),
  );

  it('drops only the malformed parts', () => {
    const raw = {
      v: 1,
      cards: {
        'kafka/a': { step: 1, due: TODAY },
        'kafka/b': { step: 99, due: TODAY },
        '../x': { step: 1, due: 1 },
      },
      bookmarks: ['kafka/a', 'kafka/a', 7, 'javascript:alert(1)'],
      scores: [score(1, 2), { ...score(3, 2) }, { ...score(1, 2), level: 'expert' }],
      days: { [TODAY]: 2, monday: 1, [TODAY - 1]: -4 },
    };
    expect(parseStudy(JSON.stringify(raw))).toEqual({
      v: 1,
      cards: { 'kafka/a': { step: 1, due: TODAY } },
      bookmarks: ['kafka/a'],
      scores: [score(1, 2)],
      days: { [TODAY]: 2 },
    });
  });

  it('keeps the newest days when there are too many', () => {
    const days = Object.fromEntries(
      Array.from({ length: STUDY_LIMITS.days + 5 }, (_, index) => [index, 1]),
    );
    const parsed = parseStudy(JSON.stringify({ ...EMPTY_STUDY, days }));
    expect(Object.keys(parsed.days)).toHaveLength(STUDY_LIMITS.days);
    expect(parsed.days['0']).toBeUndefined();
  });
});
