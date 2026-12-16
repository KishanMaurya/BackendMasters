'use client';

import { useEffect } from 'react';
import { claimView, localDay, VIEWS_ENDPOINT } from '../views';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function send(slug: string) {
  if (!claimView(slug, localDay(new Date()), storage())) return;
  const body = JSON.stringify({ slug });
  // A beacon survives the reader leaving straight away. Fall back where it's refused.
  if (navigator.sendBeacon?.(VIEWS_ENDPOINT, body)) return;
  void fetch(VIEWS_ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => undefined);
}

/** Counts a view once the article has actually been on screen, not when it's opened in the background. */
export function ViewCounter({ slug }: { slug: string }) {
  useEffect(() => {
    if (document.visibilityState === 'visible') {
      send(slug);
      return;
    }
    function onVisible() {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', onVisible);
      send(slug);
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [slug]);

  return null;
}
