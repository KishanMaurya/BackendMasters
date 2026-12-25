import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { SectionHeading } from '@/components/catalog/section-heading';
import { ALL_TERMS, GLOSSARY_PATH, termHref } from '@/features/glossary/glossary';
import { RichText } from '@/features/practice/components/rich-text';
import { cn } from '@/lib/utils';
import { HOME_TERMS } from './picks';

/** The page is long enough on a phone. */
const SHOWN_ON_PHONES = 3;

export function GlossarySection() {
  return (
    <section aria-labelledby="glossary" className="border-t">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <SectionHeading
          id="glossary"
          eyebrow="Glossary"
          title="The words, in plain English."
          description="What each term means, a real example of it, and where to see it on this site."
        />
        <dl className="mt-10 grid gap-x-12 border-t sm:grid-cols-2 lg:grid-cols-3">
          {HOME_TERMS.map(({ slug, name, definition }, index) => (
            <div
              key={slug}
              className={cn('border-b py-6', index >= SHOWN_ON_PHONES && 'max-sm:hidden')}
            >
              <dt className="font-heading text-lg font-medium">
                <Link href={termHref(slug)} className="hover:text-primary hover:underline">
                  {name}
                </Link>
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">
                <RichText text={definition} />
              </dd>
            </div>
          ))}
        </dl>
        <Link
          href={GLOSSARY_PATH}
          className="mt-8 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
        >
          All {ALL_TERMS.length} terms
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </section>
  );
}
