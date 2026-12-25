import { EMPTY_PROGRESS, setComplete } from '../progress/progress';
import { activityByDay, dayNumber, recentDays, streakOf } from './activity';
import { EMPTY_LIBRARY, withDone } from './library';

const NOW = new Date(2026, 11, 25, 9, 0);
const today = dayNumber(NOW);
const daysAgo = (...days: number[]) => new Map(days.map((ago) => [today - ago, 1]));

describe('streakOf', () => {
  it.each([
    ['nothing yet', [], { current: 0, longest: 0, today: false }],
    ['only today', [0], { current: 1, longest: 1, today: true }],
    ['three days up to today', [0, 1, 2], { current: 3, longest: 3, today: true }],
    ['alive until tonight', [1, 2], { current: 2, longest: 2, today: false }],
    ['broken by a missed day', [2, 3, 4], { current: 0, longest: 3, today: false }],
    ['a longer one in the past', [0, 5, 6, 7, 8], { current: 1, longest: 4, today: true }],
  ])('%s', (_, days, expected) => {
    expect(streakOf(daysAgo(...days), NOW)).toEqual(expected);
  });
});

it('counts completed content, roadmap steps, lab challenges and practice on the reader’s own days', () => {
  const lateLastNight = new Date(2026, 11, 24, 23, 59);
  const justAfterMidnight = new Date(2026, 11, 25, 0, 1);
  const progress = setComplete(EMPTY_PROGRESS, 'article', 'a', 'hld', true, lateLastNight);
  let library = withDone(EMPTY_LIBRARY, 'step:caching', true, justAfterMidnight);
  library = withDone(library, 'lab:flash-sale', true, NOW);
  const studied = { [today]: 4, [today - 5]: 1 };
  expect([...activityByDay(progress, library, studied)]).toEqual([
    [today - 1, 1],
    [today, 6],
    [today - 5, 1],
  ]);
});

it('treats days either side of a clock change as neighbours', () => {
  for (let day = 1; day <= 365; day += 1) {
    expect(dayNumber(new Date(2026, 0, day + 1)) - dayNumber(new Date(2026, 0, day))).toBe(1);
  }
});

it('lists the last days, ending today', () => {
  const days = recentDays(daysAgo(0, 2), NOW, 7);
  expect(days.map(({ count }) => count)).toEqual([0, 0, 0, 0, 1, 0, 1]);
  expect(days.at(-1)).toMatchObject({ day: today, label: 'Friday 25 December', initial: 'F' });
});
