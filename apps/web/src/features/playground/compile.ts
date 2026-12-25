import { transform } from 'sucrase';
import { RUN_LIMITS } from './protocol';

export type Compiled =
  { ok: true; code: string } | { ok: false; text: string; line: number | null };

const USES_MODULES = /^\s*(import|export)\b/m;

/**
 * Turns TypeScript or JavaScript into what the browser runs. Types are removed, not checked.
 * Lines stay where they were, so an error's line number is the reader's own.
 */
export function compile(source: string): Compiled {
  if (source.length > RUN_LIMITS.sourceLength) {
    return { ok: false, text: 'That’s too much code to run here.', line: null };
  }
  try {
    const { code } = transform(source, {
      transforms: USES_MODULES.test(source) ? ['typescript', 'imports'] : ['typescript'],
      disableESTransforms: true,
    });
    return { ok: true, code };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'This code can’t be read.';
    const position = /\((\d+):\d+\)$/.exec(message);
    return {
      ok: false,
      text: message.replace(/^Error transforming [^:]*: /, '').replace(/\s*\(\d+:\d+\)$/, ''),
      line: position ? Number(position[1]) : null,
    };
  }
}
