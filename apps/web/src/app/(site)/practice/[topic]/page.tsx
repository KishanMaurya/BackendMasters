import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/catalog/page-header';
import { listingHref } from '@/features/articles/listing-params';
import { topicAnchor } from '@/features/catalog/categories';
import { interviewHref } from '@/features/interview/listing-params';
import { getInterviewFacets } from '@/features/interview/queries';
import { bankFor } from '@/features/practice/bank';
import { CodeSample, RichText } from '@/features/practice/components/rich-text';
import { TopicPractice } from '@/features/practice/components/topic-practice';
import { LEVEL_NAMES } from '@/features/practice/question';
import {
  getTopic,
  topicHref,
  TOPICS,
  type PracticeTopic,
  type TopicSlug,
} from '@/features/practice/topics';
import { getPublished } from '@/features/roadmaps/queries';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

/** Blocking, like article pages. See docs/ARCHITECTURE.md §6. */
export const instant = false;

export function generateStaticParams() {
  return TOPICS.map(({ slug }) => ({ topic: slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/practice/[topic]'>): Promise<Metadata> {
  const topic = getTopic((await params).topic);
  if (!topic) return {};
  return pageMetadata({
    title: `${topic.name} Quiz and Flashcards`,
    description: `Test yourself on ${topic.name}, with every answer explained. ${topic.covers}`,
    path: topicHref(topic.slug),
  });
}

/** Where to learn the topic on this site. Only what's published. */
async function linksFor({ tags, technology, tryIt }: PracticeTopic) {
  const [published, facets] = await Promise.all([getPublished(), getInterviewFacets()]);
  const articles = tags.flatMap((name) => {
    const tag = topicAnchor(name);
    const count = published.articles[tag] ?? 0;
    if (count === 0) return [];
    return [
      { label: `${name}: ${count} article${count === 1 ? '' : 's'}`, href: listingHref({ tag }) },
    ];
  });
  return [
    ...articles,
    ...(facets.technologies.includes(technology)
      ? [{ label: 'Interview questions', href: interviewHref({ technology }) }]
      : []),
    ...(tryIt ? [tryIt] : []),
  ];
}

export default async function TopicPage({ params }: PageProps<'/practice/[topic]'>) {
  const topic = getTopic((await params).topic);
  if (!topic) notFound();

  const { slug, name, covers } = topic;
  const questions = bankFor(slug as TopicSlug);
  const links = await linksFor(topic);

  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: 'Practice', path: '/practice' },
          { name, path: topicHref(slug) },
        ])}
      />
      <PageHeader
        crumbs={[{ label: 'Practice', href: '/practice' }, { label: name }]}
        title={`${name} quiz and flashcards`}
        lede={covers}
      />
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
        <div className="min-w-0 space-y-14">
          <TopicPractice topic={slug} questions={questions} />

          <section aria-labelledby="all">
            <h2 id="all" className="text-2xl font-semibold tracking-tight">
              Every question
            </h2>
            <p className="mt-2 text-muted-foreground">
              Open one to see its answer. Try the quiz first, or you’ll only be remembering this
              page.
            </p>
            <ul className="mt-5 divide-y rounded-xl border bg-card">
              {questions.map(({ key, ask, code, answer, why, level }) => (
                <li key={key}>
                  <details className="group">
                    <summary className="cursor-pointer p-4 marker:text-muted-foreground hover:bg-muted/50 sm:px-5">
                      <span className="font-medium">
                        <RichText text={ask} />
                      </span>
                      <span className="ml-2 font-mono text-xs whitespace-nowrap text-muted-foreground">
                        {LEVEL_NAMES[level]}
                      </span>
                    </summary>
                    <div className="space-y-3 px-4 pb-5 sm:px-5">
                      {code && <CodeSample code={code} />}
                      <p className="font-medium text-primary">
                        <RichText text={answer} />
                      </p>
                      <p className="leading-relaxed text-muted-foreground">
                        <RichText text={why} />
                      </p>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-8">
          {links.length > 0 && (
            <section aria-labelledby="learn-it">
              <h2 id="learn-it" className="text-lg font-medium">
                Learn it here
              </h2>
              <ul className="mt-3 space-y-2">
                {links.map(({ label, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="group/link inline-flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
                    >
                      {label}
                      <ArrowRight aria-hidden className="size-3.5 shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="others">
            <h2 id="others" className="text-lg font-medium">
              Other topics
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm lg:flex-col">
              {TOPICS.filter((other) => other.slug !== slug).map((other) => (
                <li key={other.slug}>
                  <Link
                    href={topicHref(other.slug)}
                    className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {other.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <p className="text-sm text-muted-foreground">
            Your scores and cards are kept in this browser only.
          </p>
        </aside>
      </div>
    </>
  );
}
