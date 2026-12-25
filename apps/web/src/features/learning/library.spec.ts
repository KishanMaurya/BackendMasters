import {
  EMPTY_LIBRARY,
  isSaved,
  LIBRARY_LIMITS,
  parseLibrary,
  withDone,
  withItemSaved,
  withViewed,
  type LibraryItem,
} from './library';

const at = '2026-12-25T10:00:00.000Z';
const item = (slug: string, kind: LibraryItem['kind'] = 'article'): LibraryItem => ({
  kind,
  slug,
  title: `Title of ${slug}`,
  at,
});

describe('library', () => {
  it('saves and removes items, telling kinds with the same slug apart', () => {
    let library = withItemSaved(EMPTY_LIBRARY, item('caching'), true);
    library = withItemSaved(library, item('caching', 'question'), true);
    expect(library.saved.map(({ kind }) => kind)).toEqual(['question', 'article']);
    library = withItemSaved(library, item('caching'), false);
    expect(isSaved(library, item('caching'))).toBe(false);
    expect(isSaved(library, item('caching', 'question'))).toBe(true);
  });

  it('lists each viewed item once, newest first, up to a limit', () => {
    let library = EMPTY_LIBRARY;
    for (let index = 0; index < LIBRARY_LIMITS.recent + 4; index += 1)
      library = withViewed(library, item(`a-${index}`));
    library = withViewed(library, item('a-10'));
    expect(library.recent).toHaveLength(LIBRARY_LIMITS.recent);
    expect(library.recent[0]?.slug).toBe('a-10');
    expect(library.recent.filter(({ slug }) => slug === 'a-10')).toHaveLength(1);
  });

  it('keeps the first date something was done, and forgets it when undone', () => {
    const first = withDone(EMPTY_LIBRARY, 'step:caching', true, new Date(at));
    const again = withDone(first, 'step:caching', true, new Date('2027-01-01T00:00:00Z'));
    expect(again.done['step:caching']).toBe(at);
    expect(withDone(again, 'step:caching', false).done).toEqual({});
  });

  it('survives storage', () => {
    const library = {
      ...withDone(
        withViewed(withItemSaved(EMPTY_LIBRARY, item('a'), true), item('b')),
        'lab:x',
        true,
      ),
      roadmap: 'backend-engineer',
    };
    expect(parseLibrary(JSON.stringify(library))).toEqual(library);
  });

  it('drops anything malformed, including slugs that could become other links', () => {
    expect(parseLibrary(null)).toBe(EMPTY_LIBRARY);
    expect(parseLibrary('not json')).toBe(EMPTY_LIBRARY);
    expect(parseLibrary('{"v":9}')).toBe(EMPTY_LIBRARY);
    const parsed = parseLibrary(
      JSON.stringify({
        v: 1,
        saved: [
          item('good'),
          item('good'),
          item('../admin'),
          { ...item('x'), kind: 'page' },
          { ...item('y'), at: 'never' },
          { ...item('z'), title: 5 },
          null,
        ],
        recent: 'junk',
        done: { 'step:a': at, 'step:b': 'yesterday-ish', 'step:c': 4 },
        roadmap: '//evil.example',
      }),
    );
    expect(parsed.saved.map(({ slug }) => slug)).toEqual(['good']);
    expect(parsed).toMatchObject({ recent: [], done: { 'step:a': at }, roadmap: null });
  });
});
