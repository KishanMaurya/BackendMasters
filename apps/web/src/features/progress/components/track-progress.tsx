'use client';

import type { CategorySlug } from '@backendmasters/shared';
import { completedInTrack, completedOf } from '../progress';
import { useProgress } from '../progress-store';
import { ProgressMeter } from './progress-meter';

/** Progress through a track. Shows nothing until the reader has completed something here. */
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
  return <ProgressMeter done={done} total={total} className={className} />;
}

/** Progress through a module's lessons, which are articles. Hidden until one is done. */
export function LessonsProgress({
  slugs,
  label,
  className,
}: {
  slugs: readonly string[];
  label?: string;
  className?: string;
}) {
  const progress = useProgress();
  if (progress === null || slugs.length === 0) return null;
  const done = completedOf(progress, 'article', slugs);
  if (done === 0) return null;
  return <ProgressMeter done={done} total={slugs.length} label={label} className={className} />;
}
