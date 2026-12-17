'use client';

import { Check } from 'lucide-react';
import { isComplete } from '@/features/progress/progress';
import { useProgress } from '@/features/progress/progress-store';

/** A tick on a lesson the reader has completed. */
export function LessonDone({ slug }: { slug: string }) {
  const progress = useProgress();
  if (progress === null || !isComplete(progress, 'article', slug)) return null;
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs text-primary">
      <Check aria-hidden className="size-3.5" />
      Done
    </span>
  );
}
