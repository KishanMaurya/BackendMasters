'use client';

import { markDone, useLibrary } from '@/features/learning/library-store';

/** Ticks a step off, in this browser. The title is its label. */
export function StepCheck({
  doneKey,
  title,
  describedBy,
}: {
  doneKey: string;
  title: string;
  describedBy: string;
}) {
  const library = useLibrary();
  return (
    <label className="flex cursor-pointer items-center gap-3 font-medium has-checked:text-muted-foreground">
      <input
        type="checkbox"
        checked={library !== null && doneKey in library.done}
        // Until the reader's steps are read, the state shown might be wrong.
        disabled={library === null}
        onChange={(event) => markDone(doneKey, event.target.checked)}
        aria-describedby={describedBy}
        className="size-4 shrink-0 accent-primary"
      />
      {title}
    </label>
  );
}
