'use client';

import { Check, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';

type Status = 'idle' | 'copied' | 'failed';

const LABEL: Record<Status, string> = {
  idle: 'Share',
  copied: 'Link copied',
  failed: 'Couldn’t copy',
};

/** Opens the device's own share menu, or copies the link where there isn't one. No trackers. */
export function ShareButton({ title, path }: { title: string; path: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function share() {
    const url = new URL(path, window.location.origin).href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // Closing the menu is a choice, not a failure.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    let next: Status = 'copied';
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      next = 'failed';
    }
    setStatus(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), 2500);
  }

  const Icon = status === 'copied' ? Check : Share2;
  return (
    <button
      type="button"
      onClick={() => void share()}
      className={buttonVariants({ variant: 'outline' })}
    >
      <Icon aria-hidden />
      <span aria-live="polite">{LABEL[status]}</span>
    </button>
  );
}
