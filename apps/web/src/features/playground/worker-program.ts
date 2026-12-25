import type { Level, Tests } from './protocol';

export interface WorkerInput {
  code: string;
  tests: Tests | null;
  maxOutputs: number;
}

/** The parts of a worker this uses, so tests can stand in for one. */
export interface WorkerScope {
  postMessage: (message: unknown) => void;
  addEventListener: (type: string, listener: (event: never) => void) => void;
  setTimeout: (handler: () => void, ms?: number) => unknown;
  clearTimeout: (id: never) => void;
  setInterval: (handler: () => void, ms?: number) => unknown;
  clearInterval: (id: never) => void;
  console: object;
  eval: (source: string) => unknown;
}

/**
 * Runs inside the worker. Its source text is sent there, so it must stand alone: it can use
 * nothing imported or declared outside its own body, except types.
 */
export function workerProgram(scope: WorkerScope, input: WorkerInput): void {
  const FILE = 'playground.js';
  const post = scope.postMessage.bind(scope);
  let outputs = 0;

  /** Text for a value, much as a browser console or Node would show it. */
  function show(value: unknown, depth = 0, seen: unknown[] = []): string {
    if (typeof value === 'string') return depth === 0 ? value : JSON.stringify(value);
    if (typeof value === 'bigint') return `${value}n`;
    if (Object.is(value, -0)) return '-0';
    if (typeof value === 'symbol') return value.toString();
    if (typeof value === 'function') return `[Function ${value.name || '(anonymous)'}]`;
    if (typeof value !== 'object' || value === null) return String(value);
    if (seen.includes(value)) return '[Circular]';
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (value instanceof Date)
      return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
    if (value instanceof RegExp) return String(value);
    if (value instanceof Promise) return 'Promise {}';

    const inside = [...seen, value];
    const next = (item: unknown) => show(item, depth + 1, inside);
    const list = (items: string[], open: string, close: string) => {
      if (items.length === 0) return `${open}${close}`;
      const shown = items.slice(0, 100);
      if (items.length > shown.length) shown.push(`… ${items.length - shown.length} more`);
      const line = `${open} ${shown.join(', ')} ${close}`;
      if (line.length <= 76 && !line.includes('\n')) {
        return open.endsWith('[') ? `${open}${shown.join(', ')}${close}` : line;
      }
      const indent = '  '.repeat(depth + 1);
      return `${open}\n${shown.map((item) => indent + item).join(',\n')}\n${'  '.repeat(depth)}${close}`;
    };
    if (depth > 4) return Array.isArray(value) ? '[…]' : '{…}';
    if (Array.isArray(value)) return list(Array.from(value, next), '[', ']');
    if (ArrayBuffer.isView(value) && 'length' in value) {
      return list(
        Array.from(value as unknown as ArrayLike<unknown>, next),
        `${value.constructor.name} [`,
        ']',
      );
    }
    if (value instanceof Set) return list(Array.from(value, next), `Set(${value.size}) {`, '}');
    if (value instanceof Map) {
      const pairs = Array.from(value, ([key, item]) => `${next(key)} => ${next(item)}`);
      return list(pairs, `Map(${value.size}) {`, '}');
    }
    const name: unknown = (value as object).constructor?.name;
    const prefix = typeof name === 'string' && name !== 'Object' && name ? `${name} {` : '{';
    const entries = Object.entries(value).map(([key, item]) => {
      const label = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
      return `${label}: ${next(item)}`;
    });
    return list(entries, prefix, '}');
  }

  function safely(value: unknown): string {
    try {
      return show(value);
    } catch {
      return '[A value that can’t be shown]';
    }
  }

  function print(level: Level, values: unknown[]): void {
    outputs += 1;
    if (outputs > input.maxOutputs + 1) return;
    const text =
      outputs > input.maxOutputs
        ? `Only the first ${input.maxOutputs} lines are shown.`
        : values.map(safely).join(' ');
    post({ type: 'output', level, text });
  }

  function fail(error: unknown): void {
    const stack = error instanceof Error ? String(error.stack) : '';
    const line = /playground\.js:(\d+)/.exec(stack)?.[1];
    const text = error instanceof Error ? safely(error) : `Uncaught ${safely(error)}`;
    post({ type: 'error', text, line: line ? Number(line) : null });
  }

  const methods: Record<string, (...values: unknown[]) => void> = {};
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    methods[level] = (...values) => print(level, values);
  }
  methods.debug = methods.log as () => void;
  methods.table = methods.log as () => void;
  methods.dir = (value) => print('log', [value]);
  Object.assign(scope.console, methods);

  // The program is finished once its own code has returned and no timers are left.
  const timers = new Set<unknown>();
  const native = {
    setTimeout: scope.setTimeout.bind(scope),
    clearTimeout: scope.clearTimeout.bind(scope),
    setInterval: scope.setInterval.bind(scope),
    clearInterval: scope.clearInterval.bind(scope),
  };
  let returned = false;
  let finished = false;
  function finishIfIdle(): void {
    if (!returned || timers.size > 0) return;
    // A turn later, so promises that have settled can run, and start more timers.
    native.setTimeout(() => {
      if (finished || timers.size > 0) return;
      finished = true;
      post({ type: 'done' });
    });
  }
  type Callback = (...args: unknown[]) => void;
  scope.setTimeout = ((handler: Callback, ms?: number, ...args: unknown[]) => {
    const id = native.setTimeout(() => {
      timers.delete(id);
      try {
        handler(...args);
      } finally {
        finishIfIdle();
      }
    }, ms);
    timers.add(id);
    return id;
  }) as WorkerScope['setTimeout'];
  scope.setInterval = ((handler: Callback, ms?: number, ...args: unknown[]) => {
    const id = native.setInterval(() => handler(...args), ms);
    timers.add(id);
    return id;
  }) as WorkerScope['setInterval'];
  const clear = (id: never) => {
    native.clearTimeout(id);
    native.clearInterval(id);
    timers.delete(id);
    finishIfIdle();
  };
  scope.clearTimeout = clear;
  scope.clearInterval = clear;

  scope.addEventListener('error', (event: { error?: unknown; preventDefault?: () => void }) => {
    event.preventDefault?.();
    fail(event.error);
  });
  scope.addEventListener(
    'unhandledrejection',
    (event: { reason?: unknown; preventDefault?: () => void }) => {
      event.preventDefault?.();
      fail(event.reason);
    },
  );

  function same(a: unknown, b: unknown): boolean {
    if (Object.is(a, b) || (a === 0 && b === 0)) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every(
        (key) =>
          key in b &&
          same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
      )
    );
  }

  function sameItems(a: unknown, b: unknown): boolean {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    const left = [...(b as unknown[])];
    return (a as unknown[]).every((item) => {
      const index = left.findIndex((other) => same(item, other));
      if (index >= 0) left.splice(index, 1);
      return index >= 0;
    });
  }

  async function check(tests: Tests, solve: unknown): Promise<void> {
    if (typeof solve !== 'function') {
      fail(new Error(`Couldn’t find a function called ${tests.functionName}.`));
      return;
    }
    for (const [index, { args, expected }] of tests.cases.entries()) {
      const wanted = JSON.stringify(expected);
      // Copies, so a function that changes its input can't affect what's compared.
      const copies = JSON.parse(JSON.stringify(args)) as unknown[];
      let result = { index, passed: false, got: '', expected: wanted, reordered: false };
      try {
        const got: unknown = await (solve as (...values: unknown[]) => unknown)(...copies);
        const passed = same(got, expected);
        const reordered = !passed && sameItems(got, expected);
        const shown = typeof got === 'string' ? JSON.stringify(got) : safely(got);
        result = { ...result, passed, got: shown, reordered };
      } catch (error) {
        result = { ...result, got: safely(error) };
      }
      post({ type: 'case', result });
    }
  }

  const { code, tests } = input;
  const name = tests && /^[A-Za-z_$][\w$]*$/.test(tests.functionName) ? tests.functionName : null;
  // On the first line, so the reader's line numbers stay right. The newline ends any comment.
  const source =
    `(async () => { const exports = {}, require = (name) => { throw new Error("Packages can’t be imported here, so " + JSON.stringify(name) + " isn’t available."); }; ${code}\n` +
    `;return ${name ? `typeof ${name} === 'function' ? ${name} : undefined` : 'undefined'}; })()` +
    `\n//# sourceURL=${FILE}`;

  post({ type: 'started' });
  void (async () => {
    try {
      const solve = await (scope.eval(source) as Promise<unknown>);
      if (tests) await check(tests, solve);
    } catch (error) {
      fail(error);
    }
    returned = true;
    finishIfIdle();
  })();
}
