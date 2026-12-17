import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { moduleLabel, type LessonContext } from '@backendmasters/shared';
import { cn } from '@/lib/utils';
import { moduleHref } from '../curriculum';

/** "Module 01 · Scaling a Service · Lesson 2 of 3", above a lesson's title. */
export function LessonBadge({ lesson }: { lesson: LessonContext }) {
  return (
    <Link
      href={moduleHref(lesson.module.slug)}
      className="inline-flex flex-wrap items-center gap-x-2 rounded-full border px-3 py-1 font-mono text-xs text-muted-foreground transition-colors duration-(--motion-fast) hover:border-foreground/30 hover:text-foreground"
    >
      <span className="text-primary">{moduleLabel(lesson.module.number)}</span>
      <span>{lesson.module.title}</span>
      <span aria-hidden>·</span>
      <span>
        Lesson {lesson.number} of {lesson.total}
      </span>
    </Link>
  );
}

function Step({
  href,
  eyebrow,
  title,
  direction,
}: {
  href: string;
  eyebrow: string;
  title: string;
  direction: 'previous' | 'next';
}) {
  const Arrow = direction === 'next' ? ArrowRight : ArrowLeft;
  return (
    <Link
      href={href}
      className={cn(
        'group rounded-xl border p-4 transition-colors duration-(--motion-fast) hover:border-foreground/30',
        direction === 'next' && 'text-right sm:col-start-2',
      )}
    >
      <span
        className={cn(
          'flex items-center gap-1.5 font-mono text-xs text-muted-foreground',
          direction === 'next' && 'justify-end',
        )}
      >
        {direction === 'previous' && <Arrow aria-hidden className="size-3.5" />}
        {eyebrow}
        {direction === 'next' && <Arrow aria-hidden className="size-3.5" />}
      </span>
      <span className="mt-1 block font-medium group-hover:text-primary">{title}</span>
    </Link>
  );
}

/** The previous and next lesson, or the next module after the last lesson. */
export function LessonNav({ lesson, className }: { lesson: LessonContext; className?: string }) {
  const { previous, next, nextModule } = lesson;
  if (!previous && !next && !nextModule) return null;

  return (
    <nav aria-label="Lessons" className={cn('grid gap-4 sm:grid-cols-2', className)}>
      {previous && (
        <Step
          href={`/articles/${previous.slug}`}
          eyebrow="Previous lesson"
          title={previous.title}
          direction="previous"
        />
      )}
      {next ? (
        <Step
          href={`/articles/${next.slug}`}
          eyebrow="Next lesson"
          title={next.title}
          direction="next"
        />
      ) : (
        nextModule && (
          <Step
            href={moduleHref(nextModule.slug)}
            eyebrow={`Next · ${moduleLabel(nextModule.number)}`}
            title={nextModule.title}
            direction="next"
          />
        )
      )}
    </nav>
  );
}
