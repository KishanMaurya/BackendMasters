import Link from 'next/link';
import { RichText } from '@/features/practice/components/rich-text';
import { findTerms, termHref } from '../glossary';

/** Glossary terms a site search names, above its results. */
export function TermMatches({ query }: { query: string }) {
  const terms = findTerms(query);
  if (terms.length === 0) return null;
  return (
    <section aria-labelledby="terms" className="space-y-3">
      <h2 id="terms" className="font-mono text-xs text-muted-foreground">
        In the glossary
      </h2>
      <ul className="divide-y rounded-xl border bg-card">
        {terms.map(({ slug, name, definition }) => (
          <li key={slug}>
            <Link
              href={termHref(slug)}
              className="block space-y-1 p-4 transition-colors duration-(--motion-fast) hover:bg-muted/50"
            >
              <span className="block font-medium">{name}</span>
              <span className="block text-sm text-muted-foreground">
                <RichText text={definition} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
