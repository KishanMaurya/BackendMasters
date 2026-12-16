'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  DRAFT_LIMIT,
  draftKey,
  PRACTICE_ATTRIBUTE,
  PRACTICE_EVENT,
  PRACTICE_STORAGE_KEY,
} from '../practice';

function subscribe(onChange: () => void) {
  window.addEventListener(PRACTICE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(PRACTICE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

const isPractising = () => document.documentElement.hasAttribute(PRACTICE_ATTRIBUTE);

function setPractising(on: boolean) {
  document.documentElement.toggleAttribute(PRACTICE_ATTRIBUTE, on);
  try {
    localStorage.setItem(PRACTICE_STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Private browsing can refuse storage. Practice mode still works until the page changes.
  }
  window.dispatchEvent(new Event(PRACTICE_EVENT));
}

/**
 * Practice mode hides the answer until the reader has written their own. The answer is always in
 * the server's HTML, for search engines and for anyone who prefers to read it straight away.
 */
export function PracticeMode({ slug, children }: { slug: string; children: ReactNode }) {
  const practising = useSyncExternalStore(subscribe, isPractising, () => false);
  const [revealed, setRevealed] = useState(false);
  const draft = useRef<HTMLTextAreaElement>(null);
  const answer = useRef<HTMLDivElement>(null);

  // The saved draft is read after hydration, so the server and browser render the same markup.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey(slug));
      if (saved && draft.current) draft.current.value = saved;
    } catch {
      // No saved draft is available.
    }
  }, [slug]);

  const saveDraft = (value: string) => {
    try {
      if (value) localStorage.setItem(draftKey(slug), value);
      else localStorage.removeItem(draftKey(slug));
    } catch {
      // The draft still stays on screen.
    }
  };

  const reveal = () => {
    setRevealed(true);
    // After React shows it, so focus lands on something visible.
    requestAnimationFrame(() => answer.current?.focus());
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <p className="max-w-xl text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Practice mode</span> hides the answer until
          you&apos;ve written your own, so you can compare.
        </p>
        <button
          type="button"
          aria-pressed={practising}
          onClick={() => {
            setPractising(!practising);
            setRevealed(false);
          }}
          className={buttonVariants({ variant: practising ? 'default' : 'outline' })}
        >
          {practising ? 'Practice mode on' : 'Practise this question'}
        </button>
      </div>

      <section aria-labelledby="your-answer" className="bm-practice-panel space-y-3">
        <h2 id="your-answer" className="text-2xl font-semibold tracking-tight">
          Your answer
        </h2>
        <textarea
          ref={draft}
          rows={8}
          maxLength={DRAFT_LIMIT}
          aria-labelledby="your-answer"
          aria-describedby="your-answer-hint"
          placeholder="Answer as you would out loud in an interview."
          onChange={(event) => saveDraft(event.target.value)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p id="your-answer-hint" className="text-xs text-muted-foreground">
            Saved in this browser only.
          </p>
          {!revealed && (
            <button type="button" onClick={reveal} className={buttonVariants({ size: 'lg' })}>
              Check my answer
            </button>
          )}
        </div>
      </section>

      <div
        ref={answer}
        tabIndex={-1}
        aria-label="Answer"
        data-revealed={revealed ? '' : undefined}
        className="bm-answer space-y-12 outline-none"
      >
        {children}
      </div>
    </div>
  );
}
