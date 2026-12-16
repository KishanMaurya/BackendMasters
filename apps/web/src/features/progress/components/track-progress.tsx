'use client';

import type { CategorySlug } from '@backendmasters/shared';
import { cn } from '@/lib/utils';
import { completedInTrack } from '../progress';
import { useProgress } from '../progress-store';

/** "3 of 12 done", with a bar. Shows nothing until the reader has completed something here. */
export function TrackProgress({
  track,
  total,
  className,
}: {
  track: CategorySlug;
  total: number;
  className?: string;
}) {
  const progress = useProgress();
  if (progress === null || total === 0) return null;
  const done = completedInTrack(progress, track, total);
  if (done === 0) return null;

  const percent = Math.round((done / total) * 100);
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex justify-between font-mono text-xs text-muted-foreground">
        <span>
          {done} of {total} done
        </span>
        <span aria-hidden>{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Your progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${done} of ${total} done`}
        className="h-1 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
