import Link from 'next/link';
import { PageHeader } from '@/components/catalog/page-header';
import { ADDABLE_KINDS, COMPONENTS } from '@/features/lab/catalog';
import { Lab } from '@/features/lab/components/lab';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

const TITLE = 'System Design Lab';

export const metadata = pageMetadata({
  title: TITLE,
  description:
    'Design a system, send it traffic, and break it. Connect load balancers, caches, databases and queues, then see what gives way first and why.',
  path: '/lab',
});

const RULES = [
  {
    title: 'Every component has a limit',
    text: 'Past it, the extra requests fail. Well before it, they start to wait: a component at 90% load takes ten times as long as an idle one.',
  },
  {
    title: 'A chain is as strong as its weakest link',
    text: 'A request succeeds only if everything it waits for succeeds. Work handed to a queue doesn’t count, because nobody is waiting for it.',
  },
  {
    title: 'Losing something moves its load',
    text: 'Take a cache down and its reads land on the database. Take a server down and the others share its traffic, if something in front can steer around it.',
  },
  {
    title: 'It shows the shape, not the exact numbers',
    text: 'Real capacity depends on your queries, payloads and machines. The model also leaves out network distance, retries, cold caches and cost, so load-test before you trust a number.',
  },
];

export default function LabPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: TITLE, path: '/lab' },
        ])}
      />
      <PageHeader
        crumbs={[{ label: TITLE }]}
        title={TITLE}
        lede="Design a system, send it traffic, then break it. See what gives way first, and what it takes to fix it."
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <Lab />
      </div>

      <section aria-labelledby="model" className="border-t bg-card/50">
        <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-14 sm:px-6">
          <h2 id="model" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            How the simulation works
          </h2>
          <dl className="grid gap-x-12 gap-y-6 md:grid-cols-2">
            {RULES.map(({ title, text }) => (
              <div key={title}>
                <dt className="font-medium">{title}</dt>
                <dd className="mt-1 text-muted-foreground">{text}</dd>
              </div>
            ))}
          </dl>
          <div
            className="overflow-x-auto rounded-xl border bg-card"
            role="region"
            aria-labelledby="capacities"
            tabIndex={0}
          >
            <table className="w-full min-w-[44rem] text-left text-sm">
              <caption id="capacities" className="p-4 text-left font-heading text-lg font-medium">
                What each component can take
              </caption>
              <thead className="border-y font-mono text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2 font-normal">
                    Component
                  </th>
                  <th scope="col" className="px-4 py-2 font-normal">
                    One instance
                  </th>
                  <th scope="col" className="px-4 py-2 font-normal">
                    Idle time
                  </th>
                  <th scope="col" className="px-4 py-2 font-normal">
                    When it fails
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ADDABLE_KINDS.map((kind) => {
                  const { name, capacityLabel, latencyMs, whenItFails } = COMPONENTS[kind];
                  return (
                    <tr key={kind}>
                      <th scope="row" className="px-4 py-3 font-medium">
                        {name}
                      </th>
                      <td className="px-4 py-3 font-mono text-xs">{capacityLabel}</td>
                      <td className="px-4 py-3 font-mono text-xs">{latencyMs} ms</td>
                      <td className="px-4 py-3 text-muted-foreground">{whenItFails}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-muted-foreground">
            Want the ideas behind the pieces? Start with{' '}
            <Link href="/hld" className="text-foreground underline underline-offset-4">
              High-Level Design
            </Link>{' '}
            for the building blocks, then{' '}
            <Link href="/system-design" className="text-foreground underline underline-offset-4">
              System Design
            </Link>{' '}
            for whole systems.
          </p>
        </div>
      </section>
    </>
  );
}
