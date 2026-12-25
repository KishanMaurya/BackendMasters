'use client';

import dynamic from 'next/dynamic';

/** The editor is about as large as the rest of a page, so it loads when it's asked for. */
export const LazyWorkbench = dynamic(() => import('./workbench'), {
  ssr: false,
  loading: () => (
    <div className="h-[28rem] rounded-xl border bg-card p-5">
      <p role="status" className="text-sm text-muted-foreground">
        Loading the editor…
      </p>
    </div>
  ),
});
