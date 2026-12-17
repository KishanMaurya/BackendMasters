import {
  completedInTrack,
  completedOf,
  EMPTY_PROGRESS,
  isComplete,
  parseProgress,
  setComplete,
} from './progress';

const NOW = new Date('2026-12-16T10:00:00Z');

describe('progress', () => {
  it('marks and unmarks items', () => {
    const done = setComplete(EMPTY_PROGRESS, 'article', 'a', 'hld', true, NOW);
    expect(isComplete(done, 'article', 'a')).toBe(true);
    expect(isComplete(done, 'problem', 'a')).toBe(false);
    expect(done.items['article:a']).toEqual({ track: 'hld', at: NOW.toISOString() });

    const undone = setComplete(done, 'article', 'a', 'hld', false);
    expect(isComplete(undone, 'article', 'a')).toBe(false);
    expect(isComplete(done, 'article', 'a')).toBe(true);
  });

  it('counts per track, never past what is published', () => {
    let progress = EMPTY_PROGRESS;
    progress = setComplete(progress, 'problem', 'two-sum', 'dsa', true);
    progress = setComplete(progress, 'article', 'sliding-window', 'dsa', true);
    progress = setComplete(progress, 'article', 'cache', 'hld', true);
    expect(completedInTrack(progress, 'dsa', 10)).toBe(2);
    expect(completedInTrack(progress, 'hld', 10)).toBe(1);
    expect(completedInTrack(progress, 'aws', 10)).toBe(0);
    // Something marked complete has since been taken down.
    expect(completedInTrack(progress, 'dsa', 1)).toBe(1);
  });

  it('survives anything in storage', () => {
    expect(parseProgress(null)).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('not json')).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('[]')).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('{"v":2,"items":{}}')).toEqual(EMPTY_PROGRESS);
    const stored = JSON.stringify({
      v: 1,
      items: {
        'article:a': { track: 'hld', at: '2026-12-16T10:00:00Z' },
        'article:b': { track: 'not-a-track', at: 'x' },
        'article:c': 'junk',
      },
    });
    expect(Object.keys(parseProgress(stored).items)).toEqual(['article:a']);
  });
});

describe('completedOf', () => {
  it('counts completed lessons among a set', () => {
    let progress = setComplete(EMPTY_PROGRESS, 'article', 'a', 'hld', true);
    progress = setComplete(progress, 'problem', 'b', 'dsa', true);
    expect(completedOf(progress, 'article', ['a', 'b', 'c'])).toBe(1);
    expect(completedOf(progress, 'article', [])).toBe(0);
  });
});
