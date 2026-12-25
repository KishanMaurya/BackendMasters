import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { RichText } from '@/features/practice/components/rich-text';
import { getTerm } from '../glossary';
import type { Term, TermLink } from '../term';

export function TermEntry({ term, links }: { term: Term; links: readonly TermLink[] }) {
  return (
    <div className="space-y-3 p-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="font-heading text-lg font-medium">
          <a href={`#${term.slug}`} className="hover:underline">
            {term.name}
          </a>
        </h3>
        {term.aka && (
          <p className="text-sm text-muted-foreground">
            <span className="sr-only">Also: </span>
            {term.aka}
          </p>
        )}
      </div>
      <p className="leading-relaxed">
        <RichText text={term.definition} />
      </p>
      <p className="border-l-2 pl-4 text-sm leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Example. </span>
        <RichText text={term.example} />
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <p className="text-muted-foreground">
          Related:{' '}
          {term.related.map((slug, index) => (
            <span key={slug}>
              {index > 0 && ', '}
              <a
                href={`#${slug}`}
                className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                {getTerm(slug)?.name}
              </a>
            </span>
          ))}
        </p>
        {links.map(({ label, href }) => (
          <Link
            key={href}
            href={href}
            className="group inline-flex items-center gap-1 text-primary hover:underline"
          >
            {label}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        ))}
      </div>
    </div>
  );
}
