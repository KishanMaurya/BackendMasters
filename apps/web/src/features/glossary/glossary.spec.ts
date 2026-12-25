import { CHALLENGES } from '../lab/challenges';
import { EXAMPLES, EXERCISES } from '../playground/content';
import { TOPICS, topicHref } from '../practice/topics';
import { ALL_TERMS, findTerms, getTerm, GLOSSARY } from './glossary';
import { matchesQuery, searchable } from './glossary-search';

describe('the glossary', () => {
  it('has unique addresses, none shared with a group', () => {
    const slugs = [...ALL_TERMS, ...GLOSSARY].map(({ slug }) => slug);
    expect(slugs.filter((slug, index) => slugs.indexOf(slug) !== index)).toEqual([]);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('relates each term to others that exist', () => {
    for (const { slug, related } of ALL_TERMS) {
      expect(related.length, slug).toBeGreaterThan(1);
      expect(related, slug).not.toContain(slug);
      for (const other of related) expect(getTerm(other), `${slug} > ${other}`).toBeDefined();
    }
  });

  it('keeps definitions short and gives every term an example', () => {
    for (const { slug, definition, example } of ALL_TERMS) {
      expect(definition.length, slug).toBeLessThanOrEqual(220);
      expect(example.length, slug).toBeGreaterThan(40);
      for (const text of [definition, example]) {
        expect(text.split('`').length % 2, `${slug} has an unclosed backtick`).toBe(1);
      }
    }
  });

  it('links only to things on this site that exist', () => {
    const known = new Set([
      '/lab',
      ...CHALLENGES.map(({ id }) => `/lab#${id}`),
      ...[...EXAMPLES, ...EXERCISES].map(({ id }) => `/playground#${id}`),
      ...TOPICS.map(({ slug }) => topicHref(slug)),
    ]);
    for (const { slug, link } of ALL_TERMS) {
      if (link) expect(known.has(link.href), `${slug} > ${link.href}`).toBe(true);
    }
  });
});

describe('findTerms', () => {
  const names = (query: string) => findTerms(query).map(({ slug }) => slug);

  it('finds a term by name, or by another name for it', () => {
    expect(names('idempotency')).toEqual(['idempotency']);
    expect(names('p99')).toEqual(['percentile']);
    expect(names('blue green')).toEqual(['blue-green-deployment']);
  });

  it('puts names that start with the query first', () => {
    expect(names('replication')[0]).toBe('replication');
    expect(names('consistency')[0]).toBe('consistency');
  });

  it('ignores a query too short to mean anything', () => {
    expect(names('')).toEqual([]);
    expect(names(' a ')).toEqual([]);
  });
});

describe('matchesQuery', () => {
  const text = searchable('N+1 queries. Running one query for a list');

  it('needs every word, in any order', () => {
    expect(matchesQuery(text, 'list query')).toBe(true);
    expect(matchesQuery(text, 'list index')).toBe(false);
  });

  it('matches everything when there is no query', () => {
    expect(matchesQuery(text, '  ')).toBe(true);
  });
});
