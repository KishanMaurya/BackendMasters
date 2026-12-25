'use client';

import { Play } from 'lucide-react';
import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { LazyWorkbench } from '@/features/playground/components/lazy-workbench';
import type { Program } from '@/features/playground/program';
import { CompleteButton } from '@/features/progress/components/complete-button';

/** Lets a reader solve the problem on its page, checked against its own examples. */
export function PracticeProblem({ program, slug }: { program: Program; slug: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        Write your own answer before reading on. It runs in your browser, and is checked against the
        examples above.
      </p>
      {open ? (
        <LazyWorkbench
          program={program}
          solvedNote={
            <>
              <p>
                It passes the examples. Before you call it done, try an empty input, a single item
                and a very large one.
              </p>
              <CompleteButton kind="problem" slug={slug} track="dsa" className="mt-3" />
            </>
          }
        />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={buttonVariants({ variant: 'outline', size: 'lg' })}
        >
          <Play aria-hidden />
          Open the editor
        </button>
      )}
    </div>
  );
}
