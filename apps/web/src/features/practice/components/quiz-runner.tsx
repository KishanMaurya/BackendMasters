'use client';

import { Check, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LEVEL_NAMES } from '../question';
import { SECONDS_PER_QUESTION, type Choices, type QuizItem } from '../quiz';
import { getTopic } from '../topics';
import { Countdown } from './countdown';
import { CodeSample, RichText } from './rich-text';

/**
 * One question at a time. Untimed, each answer is explained before the next. Timed, nothing is
 * given away until the end, and earlier answers can be changed.
 */
export function QuizRunner({
  items,
  deadline,
  onFinish,
  onQuit,
}: {
  items: readonly QuizItem[];
  /** When time runs out, as Date.now() would give it. Null when untimed. */
  deadline: number | null;
  onFinish: (choices: Choices, outOfTime: boolean) => void;
  onQuit: () => void;
}) {
  const id = useId();
  const questionRef = useRef<HTMLLegendElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<Choices>({});
  const [checked, setChecked] = useState(false);

  const timed = deadline !== null;
  const item = items[index];
  if (!item) return null;
  const { key, ask, code, answer, why, topic, level } = item.question;
  const choice = choices[key];
  const isLast = index === items.length - 1;
  const unanswered = items.filter(({ question }) => !(question.key in choices)).length;

  /** Focus follows the change, because the button that was pressed may be gone. */
  const goTo = (next: number) => {
    flushSync(() => {
      setIndex(next);
      setChecked(false);
    });
    questionRef.current?.focus();
  };
  const check = () => {
    flushSync(() => setChecked(true));
    resultRef.current?.focus();
  };
  const next = () => (isLast ? onFinish(choices, false) : goTo(index + 1));

  return (
    <form
      className="bm-quiz"
      onSubmit={(event) => {
        event.preventDefault();
        if (timed || checked) next();
        else if (choice !== undefined) check();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="font-mono text-sm text-muted-foreground">
          Question {index + 1} of {items.length}
        </p>
        {timed ? (
          <Countdown
            seconds={items.length * SECONDS_PER_QUESTION}
            deadline={deadline}
            onEnd={() => onFinish(choices, true)}
          />
        ) : (
          <Button type="button" variant="ghost" onClick={onQuit}>
            End quiz
          </Button>
        )}
      </div>
      <div aria-hidden className="mt-3 h-1 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-(--motion-base)"
          style={{ width: `${((index + 1) / items.length) * 100}%` }}
        />
      </div>

      <fieldset disabled={checked} aria-describedby={code ? `${id}-code` : undefined}>
        <legend
          ref={questionRef}
          tabIndex={-1}
          className="w-full pt-5 text-lg leading-relaxed font-medium outline-none"
        >
          <RichText text={ask} />
        </legend>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          {getTopic(topic)?.name} · {LEVEL_NAMES[level]}
        </p>
        {code && (
          <div id={`${id}-code`} className="mt-4">
            <CodeSample code={code} />
          </div>
        )}
        <div className="mt-5 space-y-2">
          {item.options.map((option) => {
            const isChoice = option === choice;
            const isAnswer = option === answer;
            const state = !checked
              ? isChoice
                ? 'chosen'
                : 'idle'
              : isAnswer
                ? 'correct'
                : isChoice
                  ? 'wrong'
                  : 'idle';
            return (
              <label key={option} className="bm-quiz-option" data-state={state}>
                <input
                  type="radio"
                  name={`${id}-${key}`}
                  checked={isChoice}
                  onChange={() => setChoices({ ...choices, [key]: option })}
                />
                <span className="min-w-0 flex-1">
                  <RichText text={option} />
                </span>
                {checked && isAnswer && (
                  <Check role="img" aria-label="Right answer" className="mt-1 size-4 shrink-0" />
                )}
                {checked && isChoice && !isAnswer && (
                  <X role="img" aria-label="Your answer" className="mt-1 size-4 shrink-0" />
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {checked && (
        <div className="mt-5">
          <p
            ref={resultRef}
            tabIndex={-1}
            className={cn(
              'font-medium outline-none',
              choice === answer ? 'text-primary' : 'text-destructive',
            )}
          >
            {choice === answer ? 'Right.' : choice === undefined ? 'Here it is.' : 'Not quite.'}
          </p>
          <p className="mt-1 leading-relaxed text-muted-foreground">
            <RichText text={why} />
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {timed && index > 0 && (
          <Button type="button" size="lg" variant="outline" onClick={() => goTo(index - 1)}>
            Back
          </Button>
        )}
        {timed || checked ? (
          <Button type="submit" size="lg">
            {isLast ? 'See results' : 'Next question'}
          </Button>
        ) : (
          <>
            <Button type="submit" size="lg" disabled={choice === undefined}>
              Check answer
            </Button>
            <Button
              type="button"
              size="lg"
              variant="ghost"
              onClick={() => {
                const { [key]: _guess, ...others } = choices;
                setChoices(others);
                check();
              }}
            >
              I don’t know
            </Button>
          </>
        )}
        {timed && isLast && unanswered > 0 && (
          <p className="text-sm text-muted-foreground">{unanswered} not answered yet</p>
        )}
        {timed && (
          <Button type="button" size="lg" variant="ghost" className="ml-auto" onClick={onQuit}>
            Give up
          </Button>
        )}
      </div>
    </form>
  );
}
