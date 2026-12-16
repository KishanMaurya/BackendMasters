'use client';

import { Check, Circle } from 'lucide-react';
import type { CategorySlug } from '@backendmasters/shared';
import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/utils';
import { isComplete, type ProgressKind } from '../progress';
import { markComplete, useProgress } from '../progress-store';

/** Marks an article, problem or question as done, in this browser. */
export function CompleteButton({
  kind,
  slug,
  track,
  className,
}: {
  kind: ProgressKind;
  slug: string;
  track: CategorySlug;
  className?: string;
}) {
  const progress = useProgress();
  const done = progress !== null && isComplete(progress, kind, slug);
  const Icon = done ? Check : Circle;

  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      <button
        type="button"
        aria-pressed={done}
        // Until the reader's progress is read, the state shown might be wrong.
        disabled={progress === null}
        onClick={() => markComplete(kind, slug, track, !done)}
        className={buttonVariants({ variant: done ? 'default' : 'outline', size: 'lg' })}
      >
        <Icon aria-hidden className="size-4" />
        {done ? 'Completed' : 'Mark as complete'}
      </button>
      <span className="text-xs text-muted-foreground">Saved in this browser only.</span>
    </div>
  );
}
