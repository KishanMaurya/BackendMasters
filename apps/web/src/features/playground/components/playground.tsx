'use client';

import dynamic from 'next/dynamic';

function Placeholder() {
  return (
    <div className="h-[44rem] rounded-xl border bg-card p-5">
      <p role="status" className="text-sm text-muted-foreground">
        Loading the editor…
      </p>
      <noscript>
        <p className="mt-2 text-sm">
          The playground needs JavaScript, because your browser runs the code.
        </p>
      </noscript>
    </div>
  );
}

/** The editor is large, and the reader's code lives in their browser. */
export const Playground = dynamic(() => import('./playground-view'), {
  ssr: false,
  loading: Placeholder,
});
