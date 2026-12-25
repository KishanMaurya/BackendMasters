import type { Tests } from './protocol';

/** One version of a program's code, such as its TypeScript. */
export interface Variant {
  id: string;
  label: string;
  code: string;
  /** One way to do it, for exercises. */
  solution?: string;
}

export interface Program {
  /** Used for the reader's drafts, so changing it loses them. */
  id: string;
  variants: readonly [Variant, ...Variant[]];
  tests: Tests | null;
}
