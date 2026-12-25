import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Eyebrow } from '@/components/catalog/section-heading';
import { buttonVariants } from '@/components/ui/button-variants';
import { CHALLENGES, FIRST_CHALLENGE } from '@/features/lab/challenges';
import { COMPONENTS } from '@/features/lab/catalog';
import { inCallOrder } from '@/features/lab/design';
import { formatPercent, formatRate } from '@/features/lab/format';
import { simulate } from '@/features/lab/simulate';
import { cn } from '@/lib/utils';
import { getTrackCounts } from '@/features/articles/queries';
import { HOME_CASE_STUDIES } from './picks';

/** The first challenge as it stands, worked out by the lab's own simulation. */
export async function LabSection() {
  const { start, traffic } = FIRST_CHALLENGE;
  const { success, nodes } = simulate(start, traffic);
  const written = (await getTrackCounts())['system-design']?.articleCount ?? 0;
  const scored = CHALLENGES.filter(({ goals }) => goals !== null);

  return (
    <section aria-labelledby="lab" className="border-y bg-card/50">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-6">
          <Eyebrow>System Design Lab</Eyebrow>
          <h2 id="lab" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Build it, load it, break it.
          </h2>
          <p className="max-w-lg text-muted-foreground sm:text-lg">
            Connect servers, caches, databases and queues, then turn up the traffic. The lab shows
            what gives way first and why, in {scored.length} challenges or on a blank canvas.
          </p>
          <Link href="/lab" className={buttonVariants({ size: 'lg' })}>
            Open the lab
            <ArrowRight aria-hidden />
          </Link>
        </div>

        <figure className="bm-reveal rounded-xl border bg-card p-5">
          <figcaption className="text-sm text-muted-foreground">
            One server at {formatRate(traffic.rps)} requests a second. Only{' '}
            <span className="font-medium text-destructive">{formatPercent(success)}</span> get an
            answer.
          </figcaption>
          <ol className="mt-5 space-y-3">
            {inCallOrder(start).map(({ id, kind }) => {
              const report = nodes.get(id);
              const over = report?.status === 'overloaded';
              return (
                <li
                  key={id}
                  className={cn(
                    'rounded-lg border bg-background px-4 py-3',
                    over && 'border-destructive',
                  )}
                >
                  <div className="flex justify-between gap-4 text-sm font-medium">
                    {COMPONENTS[kind].name}
                    <span className="font-mono text-xs font-normal text-muted-foreground">
                      {kind !== 'client' && `${formatPercent(report?.load ?? 0)} · `}
                      {formatRate(report?.rps ?? 0)}/s
                    </span>
                  </div>
                  {kind !== 'client' && (
                    <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn('h-full', over ? 'bg-destructive' : 'bg-primary')}
                        style={{ width: `${Math.min(1, report?.load ?? 0) * 100}%` }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </figure>

        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h3 className="text-xl font-medium tracking-tight sm:text-2xl">
              Case studies to design yourself
            </h3>
            {written > 0 && (
              <Link
                href="/system-design"
                className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
              >
                Or read one worked through
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            )}
          </div>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {HOME_CASE_STUDIES.map(({ id, name, brief, goals }) => (
              <li key={id}>
                <Link
                  href={`/lab#${id}`}
                  className="group flex h-full flex-col gap-3 rounded-xl border bg-card p-5 transition-colors duration-(--motion-base) hover:border-primary"
                >
                  <span className="flex items-center justify-between gap-4 text-lg font-medium tracking-tight">
                    {name}
                    <ArrowRight
                      aria-hidden
                      className="size-4 shrink-0 text-muted-foreground transition-[transform,color] duration-(--motion-base) ease-(--ease-out) group-hover:translate-x-1 group-hover:text-primary"
                    />
                  </span>
                  <span className="flex-1 text-sm leading-relaxed text-muted-foreground">
                    {brief}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    Budget: {goals?.maxInstances} instances
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
