import { EMPTY_PROGRESS, setComplete, type Progress } from '../progress/progress';
import { EMPTY_LIBRARY, withDone, withViewed, type Library } from './library';
import { nextUp, type LessonOutline, type RoadmapOutline } from './next-up';

const roadmap: RoadmapOutline = {
  slug: 'backend-engineer',
  name: 'Backend Engineer',
  steps: [
    { key: 'step:docker', title: 'Docker', href: null },
    { key: 'step:caching', title: 'Caching', href: '/articles?tag=caching' },
    { key: 'lab:flash-sale', title: 'Lab: Flash sale', href: '/lab#flash-sale' },
  ],
};
const lesson = (slug: string) => ({ slug, title: slug.toUpperCase() });
const modules: LessonOutline[] = [
  { slug: 'one', title: 'One', lessons: [lesson('a'), lesson('b')] },
  { slug: 'two', title: 'Two', lessons: [lesson('c')] },
];
const finish = (progress: Progress, slug: string, day: number) =>
  setComplete(progress, 'article', slug, 'hld', true, new Date(Date.UTC(2026, 11, day)));
const view = (library: Library, slug: string) =>
  withViewed(library, { kind: 'article', slug, title: slug, at: '2026-12-25T00:00:00Z' });
const titles = (progress: Progress, library: Library) =>
  nextUp(progress, library, [roadmap], modules).map(({ title }) => title);

describe('nextUp', () => {
  it('starts a new reader on the first lesson', () => {
    expect(titles(EMPTY_PROGRESS, EMPTY_LIBRARY)).toEqual(['A']);
  });

  it('continues after the lesson finished last, then goes back for skipped ones', () => {
    expect(titles(finish(EMPTY_PROGRESS, 'a', 1), EMPTY_LIBRARY)).toEqual(['B']);
    expect(titles(finish(EMPTY_PROGRESS, 'b', 1), EMPTY_LIBRARY)).toEqual(['C']);
    const skipped = finish(finish(EMPTY_PROGRESS, 'b', 1), 'c', 2);
    expect(titles(skipped, EMPTY_LIBRARY)).toEqual(['A']);
    expect(titles(finish(skipped, 'a', 3), EMPTY_LIBRARY)).toEqual([]);
  });

  it('puts an unfinished page first, and skips steps with nothing to open', () => {
    const library = { ...view(EMPTY_LIBRARY, 'open'), roadmap: roadmap.slug };
    expect(titles(EMPTY_PROGRESS, library)).toEqual(['open', 'Caching', 'A']);
    const further = withDone(library, 'step:caching', true);
    expect(titles(EMPTY_PROGRESS, further)).toEqual(['open', 'Lab: Flash sale', 'A']);
  });

  it('doesn’t suggest the same page twice, or one already finished', () => {
    expect(titles(EMPTY_PROGRESS, view(EMPTY_LIBRARY, 'a'))).toEqual(['a']);
    expect(titles(finish(EMPTY_PROGRESS, 'old', 1), view(EMPTY_LIBRARY, 'old'))).toEqual(['A']);
  });
});
