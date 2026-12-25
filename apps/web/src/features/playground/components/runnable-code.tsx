'use client';

import { Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { LazyWorkbench } from './lazy-workbench';

/** A snippet in an article that can be run and changed where it is. */
export function RunnableCode({
  code,
  language,
  children,
}: {
  code: string;
  language: string;
  /** The highlighted snippet, shown until the reader runs it. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <LazyWorkbench
        program={{
          id: 'snippet',
          variants: [{ id: 'code', label: language, code: `${code}\n` }],
          tests: null,
        }}
        keepDrafts={false}
        runOnOpen
      />
    );
  }
  return (
    <div>
      {children}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={buttonVariants({ variant: 'outline' })}
        >
          <Play aria-hidden />
          Run this code
        </button>
        <span className="text-xs text-muted-foreground">
          Runs in your browser. You can change it too.
        </span>
      </div>
    </div>
  );
}
