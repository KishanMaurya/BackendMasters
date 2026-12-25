import type { TestCase } from './protocol';
import type { Program } from './program';

export interface Example {
  id: string;
  name: string;
  about: string;
  /** Something to change, so the reader does more than press Run. */
  tryThis: string;
  code: string;
}

export interface Exercise {
  id: string;
  name: string;
  brief: string;
  /** Where the idea is used, for after it's solved. */
  lesson: string;
  functionName: string;
  cases: readonly TestCase[];
  start: string;
  solution: string;
}

export const EXAMPLES: readonly Example[] = [
  {
    id: 'scratch',
    name: 'Blank file',
    about: 'An empty page for trying an idea. Types are optional.',
    tryThis: 'Paste something from an article and change it.',
    code: `const greeting: string = 'Hello from your own browser';

console.log(greeting);
`,
  },
  {
    id: 'event-loop',
    name: 'Event loop order',
    about:
      'Synchronous code runs first, then every waiting promise, and only then a timer, even one set to zero.',
    tryThis: 'Guess the order before you run it. Then add a promise inside the timer.',
    code: `console.log('1. synchronous');

setTimeout(() => console.log('5. timer, after every promise'), 0);

Promise.resolve()
  .then(() => console.log('3. promise'))
  .then(() => console.log('4. a promise added by a promise'));

console.log('2. still synchronous');
`,
  },
  {
    id: 'retry-with-jitter',
    name: 'Retry with jitter',
    about:
      'When a service recovers, clients that all retry on the same schedule knock it over again. Random waits spread them out.',
    tryThis: 'Remove the randomness and see how many clients land in the same slot.',
    code: `const CLIENTS = 1_000;
const BASE_MS = 100;
const SLOT_MS = 50;

/** Full jitter: anywhere between now and the exponential limit. */
function retryDelay(attempt: number): number {
  const limit = BASE_MS * 2 ** attempt;
  return Math.random() * limit;
}

// Every client failed at the same moment. When does each one come back?
const slots = new Map<number, number>();
for (let client = 0; client < CLIENTS; client++) {
  const slot = Math.floor(retryDelay(3) / SLOT_MS) * SLOT_MS;
  slots.set(slot, (slots.get(slot) ?? 0) + 1);
}

for (const [slot, count] of [...slots].sort(([a], [b]) => a - b)) {
  console.log(String(slot).padStart(4), 'ms', '#'.repeat(count / 5), count);
}
`,
  },
  {
    id: 'cache-stampede',
    name: 'Cache stampede',
    about:
      'A popular key expires and a hundred requests miss at once. Sharing one load between them saves the database.',
    tryThis: 'Call loadUser directly instead of through shareLoad, and count the queries.',
    code: `const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

let queries = 0;
async function loadUser(id: string) {
  queries += 1;
  await sleep(50);
  return { id, name: 'Ada' };
}

/** Callers who ask while a load is running wait for that one. */
const loading = new Map<string, Promise<unknown>>();
function shareLoad<T>(key: string, load: () => Promise<T>): Promise<T> {
  const running = loading.get(key) as Promise<T> | undefined;
  if (running) return running;
  const started = load().finally(() => loading.delete(key));
  loading.set(key, started);
  return started;
}

const requests = Array.from({ length: 100 }, () =>
  shareLoad('user:1', () => loadUser('1')),
);
const users = await Promise.all(requests);

console.log(users.length, 'requests answered');
console.log(queries, 'database query');
`,
  },
  {
    id: 'consistent-hashing',
    name: 'Consistent hashing',
    about:
      'Adding a server to a hash ring moves only a share of the keys. With a plain remainder, nearly all of them move.',
    tryThis: 'Set POINTS to 1 and look at how uneven the servers become.',
    code: `const POINTS = 100;
const keys = Array.from({ length: 10_000 }, (_, index) => \`user:\${index}\`);

function hash(text: string): number {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  value = Math.imul(value ^ (value >>> 15), 2246822507);
  return (value ^ (value >>> 13)) >>> 0;
}

/** Each server gets many points on the ring, which evens out its share. */
function ringOf(servers: string[]) {
  const ring = servers
    .flatMap((server) =>
      Array.from({ length: POINTS }, (_, point) => ({ at: hash(\`\${server}#\${point}\`), server })),
    )
    .sort((a, b) => a.at - b.at);
  // The first point at or after the key owns it, going round to the start.
  return (key: string) => {
    const position = hash(key);
    return (ring.find(({ at }) => at >= position) ?? ring[0]).server;
  };
}

const three = ['a', 'b', 'c'];
const four = [...three, 'd'];

const before = ringOf(three);
const after = ringOf(four);
const moved = keys.filter((key) => before(key) !== after(key)).length;
const movedByRemainder = keys.filter((key) => hash(key) % 3 !== hash(key) % 4).length;

const share = (count: number) => \`\${Math.round((count / keys.length) * 100)}%\`;
console.log('Moved with a ring:     ', share(moved));
console.log('Moved with a remainder:', share(movedByRemainder));
for (const server of four) {
  console.log(server, share(keys.filter((key) => after(key) === server).length));
}
`,
  },
  {
    id: 'circuit-breaker',
    name: 'Circuit breaker',
    about:
      'After a few failures in a row, stop calling the broken service for a while. Callers fail quickly, and it gets room to recover.',
    tryThis: 'Raise MAX_FAILURES and see how many more calls reach the broken service.',
    code: `const MAX_FAILURES = 3;
const WAIT_MS = 100;
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function breaker<T>(call: () => Promise<T>) {
  let failures = 0;
  let openedAt = 0;
  return async (): Promise<T> => {
    const open = failures >= MAX_FAILURES;
    if (open && Date.now() - openedAt < WAIT_MS) throw new Error('not called, circuit open');
    try {
      const result = await call();
      failures = 0;
      return result;
    } catch (error) {
      failures += 1;
      openedAt = Date.now();
      throw error;
    }
  };
}

let healthy = false;
let calls = 0;
const pay = breaker(async () => {
  calls += 1;
  if (!healthy) throw new Error('payment service is down');
  return 'paid';
});

async function attempt(label: string) {
  try {
    console.log(label, await pay());
  } catch (error) {
    console.warn(label, (error as Error).message);
  }
}

for (let index = 1; index <= 6; index++) await attempt(\`Request \${index}:\`);
healthy = true;
await sleep(WAIT_MS + 20);
await attempt('After a wait:');
console.log('Calls that reached the service:', calls);
`,
  },
];

export const EXERCISES: readonly Exercise[] = [
  {
    id: 'retry-delays',
    name: 'Retry delays',
    brief:
      'Return how long to wait before each retry. The first wait is baseMs, each one after is twice the last, and none is longer than maxMs.',
    lesson:
      'The cap matters as much as the doubling: without it, the tenth retry waits over a minute and a half. Real clients also add jitter, which the “Retry with jitter” example shows.',
    functionName: 'retryDelays',
    cases: [
      {
        label: 'attempts = 4, baseMs = 100, maxMs = 1000',
        args: [4, 100, 1000],
        expected: [100, 200, 400, 800],
      },
      {
        label: 'attempts = 6, baseMs = 100, maxMs = 1000',
        args: [6, 100, 1000],
        expected: [100, 200, 400, 800, 1000, 1000],
      },
      { label: 'attempts = 0, baseMs = 100, maxMs = 1000', args: [0, 100, 1000], expected: [] },
      {
        label: 'attempts = 2, baseMs = 500, maxMs = 300',
        args: [2, 500, 300],
        expected: [300, 300],
      },
    ],
    start: `function retryDelays(attempts: number, baseMs: number, maxMs: number): number[] {
  // Write your solution here.
}
`,
    solution: `function retryDelays(attempts: number, baseMs: number, maxMs: number): number[] {
  return Array.from({ length: attempts }, (_, index) => Math.min(baseMs * 2 ** index, maxMs));
}
`,
  },
  {
    id: 'percentile',
    name: 'Percentile latency',
    brief:
      'Return the pth percentile of some response times: the smallest one that at least p percent of them are at or below. They arrive in no particular order, and there is always at least one.',
    lesson:
      'One slow request in twenty hides inside an average but shows up in the 95th percentile, which is why latency targets use percentiles. Sorting text by accident is the classic bug here: 100 comes before 20.',
    functionName: 'percentile',
    cases: [
      { label: 'times = [30, 10, 20, 40], p = 50', args: [[30, 10, 20, 40], 50], expected: 20 },
      { label: 'times = [30, 10, 20, 40], p = 95', args: [[30, 10, 20, 40], 95], expected: 40 },
      { label: 'times = [100, 20, 3], p = 95', args: [[100, 20, 3], 95], expected: 100 },
      { label: 'times = [7], p = 99', args: [[7], 99], expected: 7 },
      { label: 'times = [5, 1, 4, 2, 3], p = 100', args: [[5, 1, 4, 2, 3], 100], expected: 5 },
    ],
    start: `function percentile(times: number[], p: number): number {
  // Write your solution here.
}
`,
    solution: `function percentile(times: number[], p: number): number {
  const sorted = [...times].sort((a, b) => a - b);
  const position = Math.ceil((p / 100) * sorted.length);
  return sorted[position - 1];
}
`,
  },
  {
    id: 'rate-limiter',
    name: 'Rate limiter',
    brief:
      'Requests arrive at the given times, in milliseconds and in order. Allow one if fewer than limit requests were allowed in the last windowMs. Return whether each was allowed. A request exactly windowMs old no longer counts.',
    lesson:
      'This is a sliding window log. It’s exact, but it remembers every allowed request, so busy services often keep two counters and estimate instead. Refused requests don’t count here, or a client that keeps trying would never get back in.',
    functionName: 'allowRequests',
    cases: [
      {
        label: 'times = [0, 100, 200], limit = 2, windowMs = 1000',
        args: [[0, 100, 200], 2, 1000],
        expected: [true, true, false],
      },
      {
        label: 'times = [0, 100, 1000, 1050], limit = 2, windowMs = 1000',
        args: [[0, 100, 1000, 1050], 2, 1000],
        expected: [true, true, true, false],
      },
      {
        label: 'times = [0, 500, 900, 1000], limit = 1, windowMs = 1000',
        args: [[0, 500, 900, 1000], 1, 1000],
        expected: [true, false, false, true],
      },
      { label: 'times = [], limit = 5, windowMs = 1000', args: [[], 5, 1000], expected: [] },
    ],
    start: `function allowRequests(times: number[], limit: number, windowMs: number): boolean[] {
  // Write your solution here.
}
`,
    solution: `function allowRequests(times: number[], limit: number, windowMs: number): boolean[] {
  const allowed: number[] = [];
  return times.map((now) => {
    while (allowed.length > 0 && allowed[0] <= now - windowMs) allowed.shift();
    if (allowed.length >= limit) return false;
    allowed.push(now);
    return true;
  });
}
`,
  },
  {
    id: 'lru-cache',
    name: 'LRU cache',
    brief:
      'Run a list of operations on a cache that holds capacity items. ["set", key, value] stores an item, and ["get", key] reads one. When the cache is full, storing a new key removes the least recently used. Both operations count as use. Return the result of each get, or null when the key is missing.',
    lesson:
      'A Map remembers the order keys were added, so deleting a key and adding it back moves it to the newest end. In a language without that, you’d pair a hash map with a doubly linked list, which is what interviewers usually want to hear.',
    functionName: 'runCache',
    cases: [
      {
        label: 'capacity = 2, set a, set b, get a, set c, get b, get a',
        args: [
          2,
          [
            ['set', 'a', 1],
            ['set', 'b', 2],
            ['get', 'a'],
            ['set', 'c', 3],
            ['get', 'b'],
            ['get', 'a'],
          ],
        ],
        expected: [1, null, 1],
      },
      {
        label: 'capacity = 1, set a, set b, get a, get b',
        args: [
          1,
          [
            ['set', 'a', 1],
            ['set', 'b', 2],
            ['get', 'a'],
            ['get', 'b'],
          ],
        ],
        expected: [null, 2],
      },
      {
        label: 'capacity = 2, set a, set b, set a again, set c, get a, get b',
        args: [
          2,
          [
            ['set', 'a', 1],
            ['set', 'b', 2],
            ['set', 'a', 9],
            ['set', 'c', 3],
            ['get', 'a'],
            ['get', 'b'],
          ],
        ],
        expected: [9, null],
      },
      {
        label: 'capacity = 2, set a to 0, get a, get z',
        args: [
          2,
          [
            ['set', 'a', 0],
            ['get', 'a'],
            ['get', 'z'],
          ],
        ],
        expected: [0, null],
      },
    ],
    start: `type Operation = ['set', string, number] | ['get', string];

function runCache(capacity: number, operations: Operation[]): (number | null)[] {
  // Write your solution here.
}
`,
    solution: `type Operation = ['set', string, number] | ['get', string];

function runCache(capacity: number, operations: Operation[]): (number | null)[] {
  const cache = new Map<string, number>();
  const results: (number | null)[] = [];

  for (const [kind, key, value] of operations) {
    if (kind === 'set') {
      cache.delete(key);
      cache.set(key, value);
      if (cache.size > capacity) cache.delete(cache.keys().next().value);
      continue;
    }
    if (!cache.has(key)) {
      results.push(null);
      continue;
    }
    const found = cache.get(key);
    cache.delete(key);
    cache.set(key, found);
    results.push(found);
  }
  return results;
}
`,
  },
];

const typescript = { id: 'typescript', label: 'TypeScript' } as const;

export const exampleProgram = ({ id, code }: Example): Program => ({
  id,
  variants: [{ ...typescript, code }],
  tests: null,
});

export const exerciseProgram = ({
  id,
  start,
  solution,
  functionName,
  cases,
}: Exercise): Program => ({
  id,
  variants: [{ ...typescript, code: start, solution }],
  tests: { functionName, cases },
});
