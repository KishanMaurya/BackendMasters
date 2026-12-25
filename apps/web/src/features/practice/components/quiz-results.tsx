'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import type { QuizResult } from '../quiz';
import { getTopic, topicHref } from '../topics';
import { CodeSample, RichText } from './rich-text';

function Reviewed({ result: { item, choice, right } }: { result: QuizResult }) {
  const { ask, code, answer, why } = item.question;
  return (
    <li className="space-y-3 p-4 sm:p-5">
      <p className="font-medium">
        <RichText text={ask} />
      </p>
      {code && <CodeSample code={code} />}
      <dl className="space-y-1 text-sm">
        {!right && (
          <div>
            <dt className="inline text-muted-foreground">You said: </dt>
            <dd className="inline text-destructive">
              {choice === undefined ? 'nothing' : <RichText text={choice} />}
            </dd>
          </div>
        )}
        <div>
          <dt className="inline text-muted-foreground">Answer: </dt>
          <dd className="inline font-medium text-primary">
            <RichText text={answer} />
          </dd>
        </div>
      </dl>
      <p className="text-sm leading-relaxed text-muted-foreground">
        <RichText text={why} />
      </p>
    </li>
  );
}

/** Topics with something missed, worst first. */
function missedTopics(results: readonly QuizResult[]) {
  const topics = new Map<string, { missed: number; total: number }>();
  for (const { item, right } of results) {
    const entry = topics.get(item.question.topic) ?? { missed: 0, total: 0 };
    topics.set(item.question.topic, {
      missed: entry.missed + (right ? 0 : 1),
      total: entry.total + 1,
    });
  }
  return [...topics]
    .map(([slug, counts]) => ({ slug, name: getTopic(slug)?.name ?? slug, ...counts }))
    .filter(({ missed }) => missed > 0)
    .sort((a, b) => b.missed / b.total - a.missed / a.total || b.missed - a.missed);
}

const LIST = 'divide-y rounded-xl border bg-card';

export function QuizResults({
  results,
  outOfTime,
  mixed,
  onRetry,
  onAgain,
}: {
  results: readonly QuizResult[];
  outOfTime: boolean;
  /** Whether it covered several topics. */
  mixed: boolean;
  onRetry: () => void;
  onAgain: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The button that ended the quiz has gone, so move focus to what replaced it.
  useEffect(() => heading.current?.focus(), []);

  const missed = results.filter(({ right }) => !right);
  const right = results.filter((result) => result.right);
  return (
    <div className="space-y-8">
      <div>
        <h2
          ref={heading}
          tabIndex={-1}
          className="font-heading text-3xl font-semibold tracking-tight outline-none"
        >
          {right.length} of {results.length} right
        </h2>
        <p className="mt-2 text-muted-foreground">
          {outOfTime && 'Time ran out, so anything you hadn’t answered counts as missed. '}
          {missed.length === 0
            ? 'Nothing to go over.'
            : 'What you missed is below, and is waiting in your flashcards.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {missed.length > 0 && (
            <Button size="lg" onClick={onRetry}>
              Retry what you missed
            </Button>
          )}
          <Button size="lg" variant={missed.length > 0 ? 'outline' : 'default'} onClick={onAgain}>
            New quiz
          </Button>
          {missed.length > 0 && (
            <Link
              href="/practice/review"
              className={buttonVariants({ variant: 'ghost', size: 'lg' })}
            >
              Review flashcards
            </Link>
          )}
        </div>
      </div>

      {mixed && missed.length > 0 && (
        <section aria-labelledby="by-topic">
          <h3 id="by-topic" className="text-lg font-medium">
            Topics to go over
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {missedTopics(results).map(({ slug, name, missed: count, total }) => (
              <li key={slug}>
                <Link href={topicHref(slug)} className={buttonVariants({ variant: 'outline' })}>
                  {name}
                  <span className="font-normal text-muted-foreground">
                    missed {count} of {total}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {missed.length > 0 && (
        <section aria-labelledby="missed">
          <h3 id="missed" className="text-lg font-medium">
            Missed
          </h3>
          <ul className={`mt-3 ${LIST}`}>
            {missed.map((result) => (
              <Reviewed key={result.item.question.key} result={result} />
            ))}
          </ul>
        </section>
      )}
      {right.length > 0 && (
        <details>
          <summary className="cursor-pointer text-lg font-medium">Right ({right.length})</summary>
          <ul className={`mt-3 ${LIST}`}>
            {right.map((result) => (
              <Reviewed key={result.item.question.key} result={result} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
