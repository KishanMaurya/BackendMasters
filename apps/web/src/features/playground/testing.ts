import { runInNewContext } from 'node:vm';
import { compile } from './compile';
import { parseEvent, type RunEvent, type Tests } from './protocol';
import { programFor } from './sandbox';

/** Runs the worker's real source in a separate context, as the browser would. */
export function run(
  source: string,
  tests: Tests | null = null,
  maxOutputs = 300,
): Promise<RunEvent[]> {
  const compiled = compile(source);
  if (!compiled.ok) throw new Error(compiled.text);
  return new Promise((resolve) => {
    const events: RunEvent[] = [];
    const scope: Record<string, unknown> = {
      setTimeout: (handler: () => void, ms?: number) => Number(setTimeout(handler, ms)),
      clearTimeout: (id: number) => clearTimeout(id),
      setInterval: (handler: () => void, ms?: number) => Number(setInterval(handler, ms)),
      clearInterval: (id: number) => clearInterval(id),
      console: {},
      addEventListener: () => undefined,
      postMessage: (message: unknown) => {
        const event = parseEvent(message);
        if (event) events.push(event);
        if (event?.type === 'done') resolve(events);
      },
    };
    scope.self = scope;
    const setup = 'const run = eval; self.eval = (source) => run(source);';
    runInNewContext(setup + programFor({ code: compiled.code, tests, maxOutputs }), scope);
  });
}

export const lines = (events: RunEvent[]) =>
  events.flatMap((event) => (event.type === 'output' ? [event.text] : []));
