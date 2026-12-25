import { EMPTY_PROGRESS, setComplete } from '../progress/progress';
import { EMPTY_LIBRARY, withDone } from './library';
import type { RoadmapOutline } from './next-up';
import { EMPTY_STUDY, withQuiz } from '../practice/study';
import { completedOfKind, isNewReader, startedRoadmaps, startedTracks } from './overview';

const roadmap = (slug: string, ...keys: string[]): RoadmapOutline => ({
  slug,
  name: slug,
  steps: keys.map((key) => ({ key, title: key, href: null })),
});

describe('overview', () => {
  it('puts the followed roadmap first, then the furthest along, and leaves out the rest', () => {
    let library = withDone(EMPTY_LIBRARY, 'step:a', true);
    library = { ...withDone(library, 'step:b', true), roadmap: 'followed' };
    const started = startedRoadmaps(library, [
      roadmap('one', 'step:a', 'step:z'),
      roadmap('two', 'step:a', 'step:b'),
      roadmap('untouched', 'step:y'),
      roadmap('followed', 'step:x'),
    ]);
    expect(started.map(({ slug, done }) => [slug, done])).toEqual([
      ['followed', 0],
      ['two', 2],
      ['one', 1],
    ]);
  });

  it('counts by kind and by track, and never past what’s published', () => {
    let progress = setComplete(EMPTY_PROGRESS, 'problem', 'two-sum', 'dsa', true);
    progress = setComplete(progress, 'article', 'sliding-window', 'dsa', true);
    expect(completedOfKind(progress, 'problem')).toBe(1);
    expect(completedOfKind(progress, 'question')).toBe(0);
    const tracks = [
      { slug: 'dsa' as const, name: 'DSA', href: '/dsa', total: 1 },
      { slug: 'aws' as const, name: 'AWS', href: '/aws', total: 4 },
    ];
    expect(startedTracks(progress, tracks)).toMatchObject([{ slug: 'dsa', done: 1 }]);
  });

  it('knows a new reader', () => {
    expect(isNewReader(EMPTY_PROGRESS, EMPTY_LIBRARY, EMPTY_STUDY)).toBe(true);
    expect(isNewReader(EMPTY_PROGRESS, { ...EMPTY_LIBRARY, roadmap: 'x' }, EMPTY_STUDY)).toBe(
      false,
    );
    expect(isNewReader(EMPTY_PROGRESS, withDone(EMPTY_LIBRARY, 'step:a', true), EMPTY_STUDY)).toBe(
      false,
    );
    const quizzed = withQuiz(EMPTY_STUDY, null, [], 1);
    expect(isNewReader(EMPTY_PROGRESS, EMPTY_LIBRARY, quizzed)).toBe(false);
  });
});
