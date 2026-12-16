'use client';

import { Check, CircleAlert, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import type { Quiz } from '@backendmasters/shared';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Predict first: the reader commits to an answer before seeing the explanation. The explanation
 * is in the page from the start, hidden, so search engines and readers without JavaScript have it.
 */
export function QuizBlock({ quiz }: { quiz: Quiz }) {
  const id = useId();
  const resultRef = useRef<HTMLParagraphElement>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = checked && choice === quiz.answer;

  return (
    <form
      className="bm-quiz"
      aria-labelledby={`${id}-label`}
      onSubmit={(event) => {
        event.preventDefault();
        if (choice === null) return;
        setChecked(true);
        // The button that had focus goes away, so move focus to the result it produced.
        requestAnimationFrame(() => resultRef.current?.focus());
      }}
    >
      <p id={`${id}-label`} className="bm-quiz-label">
        Check yourself
      </p>
      <fieldset disabled={checked}>
        <legend className="bm-quiz-question">{quiz.question}</legend>
        <div className="mt-4 space-y-2">
          {quiz.options.map((option, index) => {
            const isAnswer = index === quiz.answer;
            const isChoice = index === choice;
            return (
              <label
                key={option}
                className="bm-quiz-option"
                data-state={
                  checked
                    ? isAnswer
                      ? 'correct'
                      : isChoice
                        ? 'wrong'
                        : 'idle'
                    : isChoice
                      ? 'chosen'
                      : 'idle'
                }
              >
                <input
                  type="radio"
                  name={`${id}-choice`}
                  value={index}
                  checked={isChoice}
                  onChange={() => setChoice(index)}
                />
                <span className="flex-1">{option}</span>
                {checked && isAnswer && (
                  <Check role="img" aria-label="Correct answer" className="size-4 shrink-0" />
                )}
                {checked && isChoice && !isAnswer && (
                  <X role="img" aria-label="Your answer" className="size-4 shrink-0" />
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {!checked && (
        <Button type="submit" className="mt-4" disabled={choice === null}>
          Check answer
        </Button>
      )}

      {checked && (
        <p
          ref={resultRef}
          tabIndex={-1}
          className={cn('bm-quiz-result', correct ? 'text-primary' : 'text-destructive')}
        >
          {correct ? 'Right.' : 'Not quite.'}
        </p>
      )}
      <p hidden={!checked} className="bm-quiz-explanation">
        {quiz.explanation}
      </p>
      {checked && (
        <button
          type="button"
          className="mt-3 text-sm text-primary underline underline-offset-3"
          onClick={() => {
            setChoice(null);
            setChecked(false);
          }}
        >
          Try again
        </button>
      )}
    </form>
  );
}

/** Shown in place of a quiz the author needs to fix. */
export function QuizProblem({ message }: { message: string }) {
  return (
    <div role="alert" className="bm-quiz bm-quiz-problem">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
      <p>
        <span className="font-medium">This quiz needs fixing:</span> {message}
      </p>
    </div>
  );
}
