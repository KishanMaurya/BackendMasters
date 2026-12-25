import { CircleAlert, CircleCheck, CircleX } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Tests } from '../protocol';
import type { Line, RunState } from './use-run';

function OutputLine({ level, text, line }: Line) {
  return (
    <li
      className={cn(
        'px-4 py-1 whitespace-pre-wrap [overflow-wrap:anywhere]',
        level === 'error' && 'bg-destructive/10 text-destructive',
        level === 'warn' && 'text-chart-3',
      )}
    >
      {level === 'error' && <span className="sr-only">Error: </span>}
      {text}
      {line ? <span className="text-muted-foreground"> (line {line})</span> : null}
    </li>
  );
}

function Checks({ state, tests }: { state: RunState; tests: Tests }) {
  const passed = state.cases.filter((result) => result.passed).length;
  return (
    <div className="border-b">
      <p className="px-4 pt-4 text-sm font-medium">
        {state.status === 'ended'
          ? `${passed} of ${tests.cases.length} checks pass`
          : 'What your function is checked with'}
      </p>
      <ul className="divide-y">
        {tests.cases.map(({ label, expected }, index) => {
          const result = state.cases.find((item) => item.index === index);
          const Icon = !result
            ? null
            : result.passed
              ? CircleCheck
              : result.reordered
                ? CircleAlert
                : CircleX;
          return (
            <li key={index} className="flex gap-3 px-4 py-3">
              {Icon ? (
                <Icon
                  aria-label={result?.passed ? 'Passed' : 'Not passed'}
                  className={cn(
                    'mt-0.5 size-4 shrink-0',
                    result?.passed
                      ? 'text-primary'
                      : result?.reordered
                        ? 'text-chart-3'
                        : 'text-destructive',
                  )}
                />
              ) : (
                <span aria-hidden className="mt-0.5 size-4 shrink-0 rounded-full border" />
              )}
              <dl className="min-w-0 font-mono text-xs leading-5 [overflow-wrap:anywhere]">
                <div>
                  <dt className="sr-only">Input</dt>
                  <dd>{label}</dd>
                </div>
                <div className="text-muted-foreground">
                  <dt className="inline">Expected </dt>
                  <dd className="inline text-foreground">{JSON.stringify(expected)}</dd>
                </div>
                {result && !result.passed && (
                  <div className="text-muted-foreground">
                    <dt className="inline">Got </dt>
                    <dd className="inline text-foreground">{result.got}</dd>
                    {result.reordered && (
                      <dd>The same items in another order. Check whether the problem allows it.</dd>
                    )}
                  </div>
                )}
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const EMPTY: Record<RunState['status'], string> = {
  idle: 'Run the code to see its output.',
  running: 'Running…',
  ended: 'It ran, and printed nothing.',
};

export function Output({ state, tests }: { state: RunState; tests: Tests | null }) {
  const { status, lines } = state;
  return (
    <>
      {tests && <Checks state={state} tests={tests} />}
      {lines.length > 0 ? (
        <ol className="py-3 font-mono text-[0.8125rem] leading-5">
          {lines.map((line, index) => (
            <OutputLine key={index} {...line} />
          ))}
        </ol>
      ) : (
        !(tests && status === 'ended') && (
          <p className="p-4 text-sm text-muted-foreground">{EMPTY[status]}</p>
        )
      )}
    </>
  );
}
