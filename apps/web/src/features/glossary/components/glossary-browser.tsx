'use client';

import { Search } from 'lucide-react';
import { type MouseEvent, type ReactNode, useState } from 'react';
import { flushSync } from 'react-dom';
import { matchesQuery } from '../glossary-search';

export interface BrowserGroup {
  slug: string;
  name: string;
  terms: readonly {
    slug: string;
    /** What the search looks through. */
    text: string;
    /** Rendered on the server, so the terms aren't in this component's JavaScript. */
    entry: ReactNode;
  }[];
}

export function GlossaryBrowser({ groups }: { groups: readonly BrowserGroup[] }) {
  const [query, setQuery] = useState('');
  const shown = groups
    .map((group) => ({ ...group, terms: group.terms.filter((t) => matchesQuery(t.text, query)) }))
    .filter(({ terms }) => terms.length > 0);
  const total = shown.reduce((sum, { terms }) => sum + terms.length, 0);

  /**
   * A related term may be filtered out. Clearing the search puts it back, and it has to be there
   * before this returns, because that's when the browser jumps to it.
   */
  function onClick(event: MouseEvent) {
    const link = (event.target as Element).closest('a');
    if (link?.getAttribute('href')?.startsWith('#')) flushSync(() => setQuery(''));
  }

  return (
    <div
      onClick={onClick}
      className="grid gap-8 lg:grid-cols-[minmax(0,46rem)_15rem] lg:justify-between lg:gap-12"
    >
      <div className="min-w-0 space-y-10">
        <div className="space-y-2">
          <label htmlFor="glossary-search" className="sr-only">
            Search the glossary
          </label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="glossary-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try “p99”, “lock” or “duplicates”"
              className="h-11 w-full rounded-lg border border-input bg-background pr-3 pl-9 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <p role="status" className="font-mono text-xs text-muted-foreground">
            {total} {total === 1 ? 'term' : 'terms'}
          </p>
        </div>

        {shown.length === 0 && (
          <p className="text-muted-foreground">
            Nothing matches. Try one word, or a more general one.
          </p>
        )}

        {shown.map(({ slug, name, terms }) => (
          <section key={slug} aria-labelledby={slug}>
            <h2 id={slug} className="scroll-mt-24 text-2xl font-semibold tracking-tight">
              {name}
            </h2>
            <ul className="mt-4 divide-y rounded-xl border bg-card">
              {terms.map((term) => (
                <li
                  key={term.slug}
                  id={term.slug}
                  className="scroll-mt-24 first:rounded-t-xl last:rounded-b-xl target:bg-muted/60"
                >
                  {term.entry}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <nav aria-label="Groups" className="hidden self-start lg:sticky lg:top-24 lg:block">
        <h2 className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          Groups
        </h2>
        <ul className="mt-4 space-y-2.5 text-sm">
          {shown.map(({ slug, name, terms }) => (
            <li key={slug}>
              <a
                href={`#${slug}`}
                className="flex justify-between gap-3 text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground"
              >
                {name}
                <span className="font-mono text-xs tabular-nums">{terms.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
