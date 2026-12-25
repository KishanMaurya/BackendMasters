'use client';

import dynamic from 'next/dynamic';

/** Loaded on its own, because it holds every question on the site. */
export const AllTopics = dynamic(() => import('./all-topics-view'), {
  ssr: false,
  loading: () => (
    <div className="h-72 rounded-xl border bg-card p-5">
      <p role="status" className="text-sm text-muted-foreground">
        Loading the questions…
      </p>
      <noscript>
        <p className="mt-2 text-sm">
          This needs JavaScript. Each topic’s page lists its questions and answers without it.
        </p>
      </noscript>
    </div>
  ),
});
