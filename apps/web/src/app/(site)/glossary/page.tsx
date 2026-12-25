import { PageHeader } from '@/components/catalog/page-header';
import { getPublishedSlugs } from '@/features/articles/queries';
import { GlossaryBrowser } from '@/features/glossary/components/glossary-browser';
import { TermEntry } from '@/features/glossary/components/term-entry';
import { ALL_TERMS, GLOSSARY, GLOSSARY_PATH, termHref } from '@/features/glossary/glossary';
import { searchable } from '@/features/glossary/glossary-search';
import type { Term, TermLink } from '@/features/glossary/term';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData, glossaryData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

const TITLE = 'Backend Engineering Glossary';

export const metadata = pageMetadata({
  title: TITLE,
  description:
    'Latency, idempotency, backpressure, quorum and other backend and system design terms, each with a short definition and a practical example.',
  path: GLOSSARY_PATH,
});

function linksFor({ article, link }: Term, published: readonly string[]): TermLink[] {
  return [
    ...(article && published.includes(article)
      ? [{ label: 'Read the article', href: `/articles/${article}` }]
      : []),
    ...(link ? [link] : []),
  ];
}

export default async function GlossaryPage() {
  const published = await getPublishedSlugs();
  const groups = GLOSSARY.map(({ slug, name, terms }) => ({
    slug,
    name,
    terms: terms.map((term) => ({
      slug: term.slug,
      text: searchable(`${term.name} ${term.aka ?? ''} ${term.definition}`),
      entry: <TermEntry term={term} links={linksFor(term, published)} />,
    })),
  }));

  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: 'Glossary', path: GLOSSARY_PATH },
        ])}
      />
      <JsonLd
        data={glossaryData(env.NEXT_PUBLIC_SITE_URL, {
          name: TITLE,
          path: GLOSSARY_PATH,
          terms: ALL_TERMS.map(({ slug, name, definition }) => ({
            name,
            definition: definition.replaceAll('`', ''),
            path: termHref(slug),
          })),
        })}
      />
      <PageHeader
        crumbs={[{ label: 'Glossary' }]}
        title="Glossary"
        lede="The words that come up in design reviews, incidents and interviews, each with a short meaning and an example you could give yourself."
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <GlossaryBrowser groups={groups} />
      </div>
    </>
  );
}
