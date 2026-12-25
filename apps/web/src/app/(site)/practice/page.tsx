import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/catalog/page-header';
import { buttonVariants } from '@/components/ui/button-variants';
import { bankFor } from '@/features/practice/bank';
import { DueCards, TopicScore } from '@/features/practice/components/study-summary';
import { TOPICS, topicHref } from '@/features/practice/topics';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

const TITLE = 'Quizzes and Flashcards';

export const metadata = pageMetadata({
  title: TITLE,
  description:
    'Backend quizzes and interview flashcards on JavaScript, Node.js, Java, Go, SQL, PostgreSQL, Redis, Kafka, AWS and system design, with every answer explained.',
  path: '/practice',
});

const TOOLS = [
  {
    title: 'Timed test',
    text: 'Up to 30 questions from every topic, a minute each. It ends with the topics to go over.',
    href: '/practice/test',
    action: 'Set up a test',
  },
  {
    title: 'Your flashcards',
    text: 'Everything you’ve started or missed, from every topic, on the day it’s due.',
    href: '/practice/review',
    action: 'Review cards',
  },
  {
    title: 'Interview questions',
    text: 'Longer questions to answer in your own words, with full answers to compare.',
    href: '/interview-questions',
    action: 'Open the question bank',
  },
  {
    title: 'Glossary',
    text: 'The terms these questions use, each with a short meaning and an example.',
    href: '/glossary',
    action: 'Look something up',
  },
] as const;

export default function PracticePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: TITLE, path: '/practice' },
        ])}
      />
      <PageHeader
        crumbs={[{ label: TITLE }]}
        title={TITLE}
        lede="Find out what you know and what you only recognise. Every answer comes with its reason, and what you miss comes back until it sticks."
      />

      <div className="mx-auto w-full max-w-7xl space-y-16 px-4 py-12 sm:px-6 sm:py-14">
        <section aria-labelledby="topics">
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-4">
            <h2 id="topics" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Pick a topic
            </h2>
            <DueCards />
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map(({ slug, name, covers }) => (
              <li key={slug}>
                <Link
                  href={topicHref(slug)}
                  className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-colors duration-(--motion-fast) hover:bg-muted/50"
                >
                  <span className="font-heading text-lg font-medium">{name}</span>
                  <span className="mt-1 text-sm text-muted-foreground">{covers}</span>
                  <span className="mt-auto flex flex-wrap items-center gap-x-4 pt-4 font-mono text-xs text-muted-foreground">
                    {bankFor(slug).length} questions
                    <TopicScore topic={slug} />
                    <ArrowRight
                      aria-hidden
                      className="ml-auto size-4 transition-[transform,color] duration-(--motion-base) ease-(--ease-out) group-hover:translate-x-1 group-hover:text-primary"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="everything">
          <h2 id="everything" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Across every topic
          </h2>
          <ul className="mt-6 divide-y rounded-xl border bg-card">
            {TOOLS.map(({ title, text, href, action }) => (
              <li
                key={href}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5"
              >
                <div className="max-w-xl">
                  <h3 className="font-medium">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </div>
                <Link href={href} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                  {action}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
