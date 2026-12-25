import Link from 'next/link';
import { PageHeader } from '@/components/catalog/page-header';
import { Playground } from '@/features/playground/components/playground';
import { EXERCISES } from '@/features/playground/content';
import { RUN_LIMITS } from '@/features/playground/protocol';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

const TITLE = 'Code Playground';

export const metadata = pageMetadata({
  title: TITLE,
  description:
    'Write and run JavaScript and TypeScript in your browser. Try retries, caches, circuit breakers and rate limiters, with exercises that check your answer.',
  path: '/playground',
});

const FACTS = [
  {
    title: 'It runs on your machine',
    text: 'Your code never reaches our servers. It runs in your browser, in a sandbox that can’t see this site, your files or the network.',
  },
  {
    title: 'JavaScript and TypeScript',
    text: 'Types are removed before the code runs, but not checked, so a wrong type won’t stop it. Java and Go can’t run here yet.',
  },
  {
    title: 'No packages, no page',
    text: 'Everything built into the language works, along with timers and console. Imports, fetch and the document don’t.',
  },
  {
    title: 'It stops by itself',
    text: `A program gets ${RUN_LIMITS.runMs / 1000} seconds, so an endless loop can’t freeze your browser. What you write is kept in this browser until you start again.`,
  },
];

export default function PlaygroundPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: TITLE, path: '/playground' },
        ])}
      />
      <PageHeader
        crumbs={[{ label: TITLE }]}
        title={TITLE}
        lede="Run the ideas behind the articles, change them, and see what happens. Then write a few yourself."
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <Playground />
      </div>

      <section aria-labelledby="about-playground" className="border-t bg-card/50">
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 id="about-playground" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              How it runs
            </h2>
            <dl className="mt-6 space-y-5">
              {FACTS.map(({ title, text }) => (
                <div key={title}>
                  <dt className="font-medium">{title}</dt>
                  <dd className="mt-1 text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">The exercises</h2>
            <ul className="mt-6 space-y-5">
              {EXERCISES.map(({ id, name, brief }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="font-medium underline decoration-border underline-offset-4 hover:decoration-primary"
                  >
                    {name}
                  </a>
                  <p className="mt-1 text-muted-foreground">{brief}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-muted-foreground">
              For algorithms, every{' '}
              <Link href="/dsa" className="text-foreground underline underline-offset-4">
                DSA problem
              </Link>{' '}
              with checkable examples has an editor on its page.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
