'use client';

import dynamic from 'next/dynamic';

function Placeholder() {
  return (
    <div className="h-[60rem] rounded-xl border bg-card p-5">
      <p role="status" className="text-sm text-muted-foreground">
        Loading the lab…
      </p>
      <noscript>
        <p className="mt-2 text-sm">
          The lab needs JavaScript. How it works is explained in full below.
        </p>
      </noscript>
    </div>
  );
}

/** React Flow is large, and the reader's designs live in their browser. */
export const Lab = dynamic(() => import('./lab-editor'), { ssr: false, loading: Placeholder });
