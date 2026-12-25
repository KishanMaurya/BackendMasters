import { searchable } from './glossary-search';
import type { Term } from './term';
import { CONCURRENCY } from './terms/concurrency';
import { DATA } from './terms/data';
import { DISTRIBUTED } from './terms/distributed';
import { MESSAGING } from './terms/messaging';
import { OPERATIONS } from './terms/operations';
import { PERFORMANCE } from './terms/performance';
import { RELIABILITY } from './terms/reliability';

export interface TermGroup {
  slug: string;
  name: string;
  terms: readonly Term[];
}

export const GLOSSARY: readonly TermGroup[] = [
  { slug: 'performance-and-scale', name: 'Performance and scale', terms: PERFORMANCE },
  { slug: 'reliability', name: 'Reliability', terms: RELIABILITY },
  { slug: 'data', name: 'Databases', terms: DATA },
  { slug: 'distributed-systems', name: 'Distributed systems', terms: DISTRIBUTED },
  { slug: 'concurrency', name: 'Concurrency', terms: CONCURRENCY },
  { slug: 'messaging-and-apis', name: 'Messaging and APIs', terms: MESSAGING },
  { slug: 'operations', name: 'Running it', terms: OPERATIONS },
];

export const ALL_TERMS: readonly Term[] = GLOSSARY.flatMap(({ terms }) => terms);

const BY_SLUG = new Map(ALL_TERMS.map((term) => [term.slug, term]));

export const getTerm = (slug: string): Term | undefined => BY_SLUG.get(slug);

export const GLOSSARY_PATH = '/glossary';
export const termHref = (slug: string) => `${GLOSSARY_PATH}#${slug}`;

/** For site search: terms whose name, or another name for them, contains the whole query. */
export function findTerms(query: string, limit = 3): Term[] {
  const wanted = searchable(query);
  if (wanted.length < 2) return [];
  return ALL_TERMS.filter(({ name, aka }) => searchable(`${name}, ${aka ?? ''}`).includes(wanted))
    .toSorted(
      (a, b) =>
        Number(searchable(b.name).startsWith(wanted)) -
        Number(searchable(a.name).startsWith(wanted)),
    )
    .slice(0, limit);
}
