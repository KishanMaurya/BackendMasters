'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { compile } from '../compile';
import { RUN_LIMITS, type CaseResult, type Level, type Tests } from '../protocol';
import { runInSandbox, type Run, type RunEnd } from '../sandbox';

export interface Line {
  level: Level;
  text: string;
  /** The reader's own line, when an error has one. */
  line?: number | null;
}

export interface RunState {
  status: 'idle' | 'running' | 'ended';
  lines: Line[];
  cases: CaseResult[];
  end: RunEnd | null;
}

const IDLE: RunState = { status: 'idle', lines: [], cases: [], end: null };

const ENDINGS: Record<RunEnd, string | null> = {
  finished: null,
  stopped: 'Stopped.',
  'timed-out': `Stopped after ${RUN_LIMITS.runMs / 1000} seconds. Look for a loop or a timer that never ends.`,
  flooded: 'Stopped, because it sent too much output.',
  blocked:
    'Your browser didn’t start the sandbox. An extension or a strict setting may be blocking it.',
};

export function useRun() {
  const [state, setState] = useState<RunState>(IDLE);
  const current = useRef<Run | null>(null);

  useEffect(() => () => current.current?.stop(), []);

  const run = useCallback((source: string, tests: Tests | null) => {
    current.current?.stop();
    const compiled = compile(source);
    if (!compiled.ok) {
      const { text, line } = compiled;
      setState({ ...IDLE, status: 'ended', lines: [{ level: 'error', text, line }] });
      return;
    }
    setState({ ...IDLE, status: 'running' });
    current.current = runInSandbox(
      { code: compiled.code, tests },
      (event) => {
        setState((before) => {
          switch (event.type) {
            case 'output':
              return { ...before, lines: [...before.lines, event] };
            case 'error': {
              const { text, line } = event;
              return { ...before, lines: [...before.lines, { level: 'error', text, line }] };
            }
            case 'case':
              return { ...before, cases: [...before.cases, event.result] };
            default:
              return before;
          }
        });
      },
      (end) => {
        const note = ENDINGS[end];
        setState((before) => ({
          ...before,
          status: 'ended',
          end,
          lines: note ? [...before.lines, { level: 'warn', text: note }] : before.lines,
        }));
      },
    );
  }, []);

  const stop = useCallback(() => current.current?.stop(), []);
  const clear = useCallback(() => {
    current.current?.stop();
    setState(IDLE);
  }, []);

  return { state, run, stop, clear };
}
