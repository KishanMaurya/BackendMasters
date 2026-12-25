'use client';

import { ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { contentPath, type ContentKind } from '@backendmasters/shared';
import { buttonVariants } from '@/components/ui/button-variants';
import { DueCards } from '@/features/practice/components/study-summary';
import { LEVEL_NAMES } from '@/features/practice/question';
import { hasStudied, type Study } from '@/features/practice/study';
import { useStudy } from '@/features/practice/study-store';
import { getTopic, MIXED, topicHref } from '@/features/practice/topics';
import { ProgressMeter } from '@/features/progress/components/progress-meter';
import type { Progress } from '@/features/progress/progress';
import { useProgress } from '@/features/progress/progress-store';
import { roadmapHref } from '@/features/roadmaps/roadmaps';
import { activityByDay, recentDays, streakOf } from '../activity';
import { doneAmong, type Library, type LibraryItem } from '../library';
import { clearRecent, saveItem, useLibrary } from '../library-store';
import { nextUp } from '../next-up';
import {
  completedOfKind,
  isNewReader,
  startedRoadmaps,
  startedTracks,
  type Outline,
} from '../overview';
import { StreakCard } from './streak';

const KIND_LABELS: Record<ContentKind, string> = {
  article: 'Article',
  problem: 'DSA problem',
  question: 'Interview question',
};
const DAYS_SHOWN = 14;
const SCORES_SHOWN = 5;

function Section({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="flex min-h-8 items-center justify-between gap-4">
        <h2 id={id} className="text-xl font-medium tracking-tight sm:text-2xl">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function NextUp({ progress, library, outline }: ViewProps) {
  const suggestions = nextUp(progress, library, outline.roadmaps, outline.modules);
  return (
    <Section id="next" title="Next up">
      {suggestions.length > 0 ? (
        <ul className="divide-y rounded-xl border bg-card">
          {suggestions.map(({ reason, title, href }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex items-center justify-between gap-4 p-4 transition-colors duration-(--motion-fast) hover:bg-muted/50 sm:p-5"
              >
                <span>
                  <span className="block font-mono text-xs text-muted-foreground">{reason}</span>
                  <span className="mt-1 block font-medium">{title}</span>
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground transition-[transform,color] duration-(--motion-base) ease-(--ease-out) group-hover:translate-x-1 group-hover:text-primary"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          You&apos;ve finished every lesson here so far.{' '}
          <Link href="/lab" className="text-foreground underline underline-offset-4">
            Try a lab challenge
          </Link>{' '}
          while we write more.
        </p>
      )}
    </Section>
  );
}

function Totals({ progress, library, outline }: ViewProps) {
  const { totals, practiceKeys } = outline;
  const stats = [
    { label: 'Articles', kind: 'article' as const },
    { label: 'DSA problems', kind: 'problem' as const },
    { label: 'Interview questions', kind: 'question' as const },
  ].map(({ label, kind }) => {
    const done = completedOfKind(progress, kind);
    // Something finished may since have been taken down.
    return { label, done: totals ? Math.min(done, totals[kind]) : done, total: totals?.[kind] };
  });
  stats.push({
    label: 'Labs and exercises',
    done: doneAmong(library, practiceKeys),
    total: practiceKeys.length,
  });
  return (
    <Section id="finished" title="Finished">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
        {stats.map(({ label, done, total }) => (
          <div key={label} className="bg-card p-4">
            <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-heading text-2xl font-semibold tabular-nums">
              {done}
              {total !== undefined && (
                <span className="text-base font-normal text-muted-foreground"> of {total}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function MeterList({
  items,
}: {
  items: { href: string; name: string; note?: string; done: number; total: number }[];
}) {
  return (
    <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
      {items.map(({ href, name, note, done, total }) => (
        <li key={href}>
          <p className="mb-2 flex items-baseline justify-between gap-3">
            <Link href={href} className="font-medium underline-offset-4 hover:underline">
              {name}
            </Link>
            {note && <span className="font-mono text-xs text-primary">{note}</span>}
          </p>
          <ProgressMeter done={done} total={total} label={`Your progress on ${name}`} />
        </li>
      ))}
    </ul>
  );
}

function Roadmaps({ library, outline }: ViewProps) {
  const started = startedRoadmaps(library, outline.roadmaps);
  return (
    <Section
      id="roadmaps"
      title="Roadmaps"
      action={
        started.length > 0 && (
          <Link href="/learn" className={buttonVariants({ variant: 'ghost' })}>
            All roadmaps
          </Link>
        )
      }
    >
      {started.length > 0 ? (
        <MeterList
          items={started.map(({ slug, name, following, done, steps }) => ({
            href: roadmapHref(slug),
            name,
            note: following ? 'Following' : undefined,
            done,
            total: steps.length,
          }))}
        />
      ) : (
        <>
          <p className="text-muted-foreground">
            Follow one, and its next step shows up here each time you come back.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {outline.roadmaps.map(({ slug, name }) => (
              <li key={slug}>
                <Link href={roadmapHref(slug)} className={buttonVariants({ variant: 'outline' })}>
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}

/** Recent scores, and the way back to cards that are due. */
function Practice({ study }: { study: Study }) {
  return (
    <Section
      id="practice"
      title="Practice"
      action={
        <Link href="/practice" className={buttonVariants({ variant: 'ghost' })}>
          All topics
        </Link>
      }
    >
      <div className="space-y-4">
        <DueCards />
        {study.scores.length > 0 ? (
          <ul className="divide-y rounded-xl border bg-card">
            {study.scores
              .slice(0, SCORES_SHOWN)
              .map(({ topic, level, timed, right, total, at }) => (
                <li key={at} className="flex items-baseline justify-between gap-4 p-4 text-sm">
                  <span>
                    <Link
                      href={topic === MIXED ? '/practice/test' : topicHref(topic)}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {topic === MIXED ? 'Every topic' : (getTopic(topic)?.name ?? topic)}
                    </Link>
                    <span className="ml-2 text-muted-foreground">
                      {LEVEL_NAMES[level]}
                      {timed && ', timed'}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {right} of {total}
                  </span>
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            Take a quiz to see your scores here. What you miss becomes a flashcard.
          </p>
        )}
      </div>
    </Section>
  );
}

function ItemList({
  items,
  onRemove,
}: {
  items: readonly LibraryItem[];
  onRemove?: (item: LibraryItem) => void;
}) {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {items.map((item) => (
        <li key={`${item.kind}:${item.slug}`} className="flex items-center gap-2 pr-2">
          <Link
            href={contentPath(item.kind, item.slug)}
            className="group min-w-0 flex-1 p-4 text-sm"
          >
            <span className="block font-medium underline-offset-4 group-hover:underline">
              {item.title}
            </span>
            <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
              {KIND_LABELS[item.kind]}
            </span>
          </Link>
          {onRemove && (
            <button
              type="button"
              aria-label={`Remove ${item.title} from saved`}
              onClick={() => onRemove(item)}
              className={buttonVariants({ variant: 'ghost', size: 'icon-lg' })}
            >
              <X aria-hidden />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function Lists({ library }: { library: Library }) {
  const { saved, recent } = library;
  return (
    <div className="grid items-start gap-12 lg:grid-cols-2">
      <Section id="saved" title="Saved">
        {saved.length > 0 ? (
          <ItemList items={saved} onRemove={(item) => saveItem(item, false)} />
        ) : (
          <p className="text-muted-foreground">
            Choose “Save for later” on any article, problem or question to keep it here.
          </p>
        )}
      </Section>
      {recent.length > 0 && (
        <Section
          id="recent"
          title="Recently viewed"
          action={
            <button
              type="button"
              onClick={clearRecent}
              className={buttonVariants({ variant: 'ghost' })}
            >
              Clear
            </button>
          }
        >
          <ItemList items={recent} />
        </Section>
      )}
    </div>
  );
}

interface ViewProps {
  progress: Progress;
  library: Library;
  study: Study;
  outline: Outline;
}

function Overview(props: ViewProps) {
  const { progress, library, study, outline } = props;
  const [now] = useState(() => new Date());
  const days = activityByDay(progress, library, study.days);
  const tracks = startedTracks(progress, outline.tracks);

  if (isNewReader(progress, library, study)) {
    return (
      <div className="max-w-3xl space-y-12">
        <NextUp {...props} />
        <Roadmaps {...props} />
        <p className="border-l-2 pl-4 text-muted-foreground">
          Once you&apos;ve started, your streak, your progress, and what you&apos;ve saved and
          opened show up here too.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-14">
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <NextUp {...props} />
        <StreakCard streak={streakOf(days, now)} days={recentDays(days, now, DAYS_SHOWN)} />
      </div>
      <Totals {...props} />
      <Roadmaps {...props} />
      {tracks.length > 0 && (
        <Section id="tracks" title="Tracks">
          <MeterList items={tracks} />
        </Section>
      )}
      {hasStudied(study) && <Practice study={study} />}
      <Lists library={library} />
    </div>
  );
}

export function MyLearning({ outline }: { outline: Outline }) {
  const progress = useProgress();
  const library = useLibrary();
  const study = useStudy();
  // What the reader has done is only known in their browser, just after the page loads.
  if (progress === null || library === null || study === null) {
    return (
      <div className="min-h-[36rem]">
        <noscript>
          This page needs JavaScript, because your progress is kept in your browser.
        </noscript>
      </div>
    );
  }
  return <Overview progress={progress} library={library} study={study} outline={outline} />;
}
