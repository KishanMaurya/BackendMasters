/** Messages from running code. The code is a reader's own, so nothing in one is trusted. */

export type Level = 'log' | 'info' | 'warn' | 'error';

/** A call to the reader's function, and what it should return. */
export interface TestCase {
  /** Such as "nums = [2, 7], target = 9". */
  label: string;
  args: readonly unknown[];
  expected: unknown;
}

export interface Tests {
  /** The function the reader writes. */
  functionName: string;
  cases: readonly TestCase[];
}

export interface CaseResult {
  index: number;
  passed: boolean;
  /** What came back, as text. */
  got: string;
  expected: string;
  /** The right items, in another order. Some problems accept that. */
  reordered: boolean;
}

export type RunEvent =
  | { type: 'started' }
  | { type: 'output'; level: Level; text: string }
  | { type: 'error'; text: string; line: number | null }
  | { type: 'case'; result: CaseResult }
  | { type: 'done' };

export const RUN_LIMITS = {
  /** Longest a program may run. Long enough for a few timers, short enough for a stuck loop. */
  runMs: 5_000,
  /** Longest to wait for the sandbox itself. */
  startMs: 10_000,
  outputs: 300,
  textLength: 10_000,
  /** Anything past this means the program is flooding the page. */
  events: 1_000,
  sourceLength: 50_000,
} as const;

const LEVELS: readonly Level[] = ['log', 'info', 'warn', 'error'];

const text = (value: unknown) =>
  typeof value === 'string' ? value.slice(0, RUN_LIMITS.textLength) : null;

/** Null for anything that isn't one of the messages above. */
export function parseEvent(value: unknown): RunEvent | null {
  if (typeof value !== 'object' || value === null) return null;
  const event = value as Record<string, unknown>;
  switch (event.type) {
    case 'started':
    case 'done':
      return { type: event.type };
    case 'output': {
      const level = LEVELS.find((known) => known === event.level);
      const output = text(event.text);
      return level && output !== null ? { type: 'output', level, text: output } : null;
    }
    case 'error': {
      const message = text(event.text);
      const line = typeof event.line === 'number' && event.line > 0 ? event.line : null;
      return message === null ? null : { type: 'error', text: message, line };
    }
    case 'case': {
      if (typeof event.result !== 'object' || event.result === null) return null;
      const { index, passed, got, expected, reordered } = event.result as Record<string, unknown>;
      const gotText = text(got);
      const expectedText = text(expected);
      if (typeof index !== 'number' || gotText === null || expectedText === null) return null;
      return {
        type: 'case',
        result: {
          index,
          passed: passed === true,
          got: gotText,
          expected: expectedText,
          reordered: reordered === true,
        },
      };
    }
    default:
      return null;
  }
}
