import { parseAnswered, parseFeedback, withAnswered } from './feedback';

const parse = (body: unknown) => parseFeedback(JSON.stringify(body));

describe('parseFeedback', () => {
  it('reads a yes, and a no with or without a reason', () => {
    expect(parse({ slug: 'a', helpful: true })).toEqual({ slug: 'a', helpful: true });
    expect(parse({ slug: 'a', helpful: false })).toEqual({ slug: 'a', helpful: false });
    expect(parse({ slug: 'a', helpful: false, reason: 'unclear' })).toEqual({
      slug: 'a',
      helpful: false,
      reason: 'unclear',
    });
  });

  it('drops a reason for a yes, and anything else that was sent', () => {
    expect(parse({ slug: 'a', helpful: true, reason: 'unclear', email: 'x@y.z' })).toEqual({
      slug: 'a',
      helpful: true,
    });
  });

  it('refuses what the page would never send', () => {
    expect(parse({ slug: '../admin', helpful: true })).toBeNull();
    expect(parse({ slug: 'a', helpful: 'yes' })).toBeNull();
    expect(parse({ slug: 'a', helpful: false, reason: 'my own words' })).toBeNull();
    expect(parse({ slug: 'a', helpful: true, padding: 'x'.repeat(600) })).toBeNull();
    expect(parse(null)).toBeNull();
    expect(parseFeedback('not json')).toBeNull();
  });
});

describe('remembering answers', () => {
  it('survives damaged storage', () => {
    expect(parseAnswered(null)).toEqual([]);
    expect(parseAnswered('{')).toEqual([]);
    expect(parseAnswered('{"a":1}')).toEqual([]);
    expect(parseAnswered('["a", 3, "Not A Slug"]')).toEqual(['a']);
  });

  it('keeps each article once and forgets the oldest past its limit', () => {
    expect(withAnswered(['a', 'b'], 'a')).toEqual(['b', 'a']);
    const many = Array.from({ length: 500 }, (_, index) => `s${index}`);
    const next = withAnswered(many, 'new');
    expect(next).toHaveLength(500);
    expect(next[0]).toBe('s1');
    expect(next.at(-1)).toBe('new');
  });
});
