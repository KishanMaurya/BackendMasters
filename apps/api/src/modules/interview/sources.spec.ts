import { toSources } from './sources.js';

describe('toSources', () => {
  it('keeps well-formed sources in order', () => {
    expect(
      toSources([
        { title: 'Envoy health checking', url: 'https://www.envoyproxy.io/docs/' },
        { title: 'An old page', url: 'http://example.com/' },
      ]),
    ).toEqual([
      { title: 'Envoy health checking', url: 'https://www.envoyproxy.io/docs/' },
      { title: 'An old page', url: 'http://example.com/' },
    ]);
  });

  it('drops anything that would not make a safe link', () => {
    expect(
      toSources([
        { title: 'Script', url: 'javascript:alert(1)' },
        { title: 'No address' },
        'just text',
        null,
        [],
        { title: 7, url: 'https://example.com/' },
      ]),
    ).toEqual([]);
  });

  it('treats a value that is not a list as no sources', () => {
    expect(toSources(null)).toEqual([]);
    expect(toSources({ title: 'x', url: 'https://example.com/' })).toEqual([]);
  });
});
