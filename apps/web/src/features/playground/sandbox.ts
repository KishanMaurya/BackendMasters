import { parseEvent, RUN_LIMITS, type RunEvent, type Tests } from './protocol';
import { workerProgram, type WorkerInput } from './worker-program';

/**
 * Runs a reader's code in their own browser, as far from the site as a page allows:
 *
 * - The frame has a sandbox without `allow-same-origin`, so its origin is unique. The site's
 *   cookies, storage and page are out of reach.
 * - Its policy refuses every kind of request, so code can't send anything anywhere.
 * - The code runs in a worker inside the frame. It can't freeze the page, and removing the
 *   frame stops it, even in the middle of a loop.
 *
 * A new frame is used for each run, so nothing carries over.
 */

/** `blob:` is for the worker, and `unsafe-eval` is what running typed-in code means. */
const POLICY =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:";

/** Passes messages between the page and the worker. */
const RELAY = `
addEventListener('message', ({ data, ports: [port] }) => {
  const worker = new Worker(URL.createObjectURL(new Blob([data.program], { type: 'text/javascript' })));
  worker.onmessage = ({ data }) => port.postMessage(data);
  worker.onerror = (event) => {
    event.preventDefault();
    port.postMessage({ type: 'error', text: event.message || 'The code could not be started.', line: null });
    port.postMessage({ type: 'done' });
  };
}, { once: true });`;

export function sandboxDocument(): string {
  return `<!doctype html><meta http-equiv="Content-Security-Policy" content="${POLICY}"><script>${RELAY}</script>`;
}

/** The worker's whole source. JSON is valid JavaScript, and nothing here is parsed as HTML. */
export function programFor(input: WorkerInput): string {
  return `(${workerProgram.toString()})(self, ${JSON.stringify(input)});`;
}

export type RunEnd = 'finished' | 'timed-out' | 'flooded' | 'stopped' | 'blocked';

export interface Run {
  stop: () => void;
}

export function runInSandbox(
  { code, tests }: { code: string; tests: Tests | null },
  onEvent: (event: RunEvent) => void,
  onEnd: (end: RunEnd) => void,
): Run {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('aria-hidden', 'true');
  frame.title = 'Code sandbox';
  frame.hidden = true;
  frame.srcdoc = sandboxDocument();

  const { port1: port, port2 } = new MessageChannel();
  let timer = setTimeout(() => end('blocked'), RUN_LIMITS.startMs);
  let started = false;
  let events = 0;
  let over = false;

  function end(reason: RunEnd) {
    if (over) return;
    over = true;
    clearTimeout(timer);
    port.close();
    frame.remove();
    onEnd(reason);
  }

  port.onmessage = ({ data }: MessageEvent<unknown>) => {
    if (over) return;
    events += 1;
    if (events > RUN_LIMITS.events) return end('flooded');
    const event = parseEvent(data);
    if (!event) return;
    if (event.type === 'started') {
      // Once only, or a program could keep restarting its own clock.
      if (started) return;
      started = true;
      clearTimeout(timer);
      timer = setTimeout(() => end('timed-out'), RUN_LIMITS.runMs);
    }
    onEvent(event);
    if (event.type === 'done') end('finished');
  };

  frame.addEventListener(
    'load',
    () => {
      const program = programFor({ code, tests, maxOutputs: RUN_LIMITS.outputs });
      // Its origin is unique, so there's no address to name. Only this frame gets the message.
      frame.contentWindow?.postMessage({ program }, '*', [port2]);
    },
    { once: true },
  );
  document.body.append(frame);
  return { stop: () => end('stopped') };
}
