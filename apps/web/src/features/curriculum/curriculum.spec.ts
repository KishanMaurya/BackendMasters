import { isReady, moduleStats, topicLinks } from './curriculum';

describe('curriculum helpers', () => {
  it('links topics to the anchors rehype-slug gives their headings', () => {
    expect(
      topicLinks('caching', ['The problem', 'Cache-aside vs. write-through', 'The problem']),
    ).toEqual([
      { title: 'The problem', href: '/articles/caching#the-problem' },
      {
        title: 'Cache-aside vs. write-through',
        href: '/articles/caching#cache-aside-vs-write-through',
      },
      { title: 'The problem', href: '/articles/caching#the-problem-1' },
    ]);
  });

  it('summarises a module', () => {
    expect(moduleStats({ lessons: [{ slug: 'a', title: 'A' }], topicCount: 1, minutes: 4 })).toBe(
      '1 lesson · 1 topic · about 4 min',
    );
    expect(
      moduleStats({
        lessons: [
          { slug: 'a', title: 'A' },
          { slug: 'b', title: 'B' },
        ],
        topicCount: 7,
        minutes: 12,
      }),
    ).toBe('2 lessons · 7 topics · about 12 min');
  });

  it('treats a module with no lessons as coming soon', () => {
    expect(isReady({ lessons: [] })).toBe(false);
    expect(isReady({ lessons: [{ slug: 'a', title: 'A' }] })).toBe(true);
  });
});
