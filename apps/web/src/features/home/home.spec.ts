import type { ArticleSummary } from '@backendmasters/shared';
import { arrangeArticles } from './arrange-articles';
import {
  HOME_CASE_STUDIES,
  HOME_EXAMPLE,
  HOME_ROADMAPS,
  HOME_TERMS,
  OTHER_ROADMAPS,
  PICK_COUNTS,
} from './picks';

const articles = (ids: string) => [...ids].map((id) => ({ id }) as ArticleSummary);
const ids = (items: ArticleSummary[]) => items.map(({ id }) => id).join('');

function arrange(featured: string, popular: string, recent: string) {
  const result = arrangeArticles({
    featured: articles(featured),
    popular: articles(popular),
    recent: articles(recent),
  });
  return [ids(result.featured), ids(result.popular), ids(result.recent)];
}

describe('arrangeArticles', () => {
  it('never shows an article twice', () => {
    expect(arrange('ab', 'acdefg', 'abcdefg')).toEqual(['ab', 'fg', 'cde']);
  });

  it('keeps the newest under recent, however popular they are', () => {
    expect(arrange('', 'abxyz', 'abcd')).toEqual(['', 'xyz', 'abc']);
  });

  it('leaves out a popular list of one', () => {
    expect(arrange('a', 'abx', 'abcd')).toEqual(['a', '', 'bcd']);
  });

  it('works with nothing published', () => {
    expect(arrange('', '', '')).toEqual(['', '', '']);
  });
});

describe('homepage picks', () => {
  it('all exist', () => {
    expect(HOME_ROADMAPS).toHaveLength(PICK_COUNTS.roadmaps);
    expect(HOME_TERMS).toHaveLength(PICK_COUNTS.terms);
    expect(OTHER_ROADMAPS.length).toBeGreaterThan(0);
    expect(HOME_CASE_STUDIES.length).toBeGreaterThan(0);
    expect(HOME_EXAMPLE).toBeDefined();
  });
});
