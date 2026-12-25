'use client';

import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import {
  FEEDBACK_REASON_LABELS,
  FEEDBACK_REASONS,
  type ArticleFeedbackInput,
} from '@backendmasters/shared';
import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/utils';
import { FEEDBACK_ENDPOINT } from '../feedback';
import { rememberAnswer, useAnswered } from '../feedback-store';

type Step = 'ask' | 'why' | 'sending' | 'done';

const focusOnMount = (element: HTMLElement | null) => element?.focus();

/** One question at the end of an article. No text box, so nobody types something personal. */
export function ArticleFeedback({ slug, className }: { slug: string; className?: string }) {
  const answered = useAnswered();
  const [step, setStep] = useState<Step>('ask');
  const [error, setError] = useState<string | null>(null);
  const button = buttonVariants({ variant: 'outline', size: 'lg' });

  async function send(answer: ArticleFeedbackInput) {
    const from = step;
    setStep('sending');
    setError(null);
    const status = await fetch(FEEDBACK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, ...answer }),
    }).then(
      (response) => response.status,
      () => 0,
    );
    if (status === 204) {
      setStep('done');
      rememberAnswer(slug);
      return;
    }
    setStep(from);
    setError(
      status === 429
        ? 'That’s a lot of answers in a short time. Please try again in a few minutes.'
        : 'That didn’t send. Please try again.',
    );
  }

  if (step === 'done') {
    return (
      <p ref={focusOnMount} tabIndex={-1} className={cn('outline-none', className)}>
        Thank you. That helps decide what to improve next.
      </p>
    );
  }
  if (answered?.includes(slug)) {
    return (
      <p className={cn('text-sm text-muted-foreground', className)}>
        You’ve told us what you thought of this article. Thank you.
      </p>
    );
  }

  const busy = answered === null || step === 'sending';
  return (
    <section aria-labelledby="feedback" className={cn('space-y-3', className)}>
      {step === 'why' ? (
        <>
          <h2 id="feedback" ref={focusOnMount} tabIndex={-1} className="font-medium outline-none">
            What was the problem?
          </h2>
          <div className="flex flex-wrap gap-2">
            {FEEDBACK_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => void send({ helpful: false, reason })}
                className={button}
              >
                {FEEDBACK_REASON_LABELS[reason]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h2 id="feedback" className="font-medium">
            Was this article helpful?
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void send({ helpful: true })}
              className={button}
            >
              <ThumbsUp aria-hidden />
              Yes
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError(null);
                setStep('why');
              }}
              className={button}
            >
              <ThumbsDown aria-hidden />
              No
            </button>
          </div>
        </div>
      )}
      <p role="status" className="text-sm text-destructive empty:hidden">
        {error}
      </p>
    </section>
  );
}
