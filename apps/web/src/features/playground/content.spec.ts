import { EXAMPLES, EXERCISES } from './content';
import { parseDrafts, withDraft, EMPTY_DRAFTS, MAX_DRAFTS } from './drafts';
import { lines, run } from './testing';

const passed = async (code: string, exercise: (typeof EXERCISES)[number]) =>
  (await run(code, exercise)).filter((event) => event.type === 'case' && event.result.passed)
    .length;

it('gives everything its own link', () => {
  const ids = [...EXAMPLES, ...EXERCISES].map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
});

describe('examples', () => {
  it.each(EXAMPLES)('$name runs and prints something', async ({ code }) => {
    const events = await run(code);
    expect(events.filter(({ type }) => type === 'error')).toEqual([]);
    expect(lines(events).length).toBeGreaterThan(0);
  });

  const outputOf = async (id: string) =>
    lines(await run(EXAMPLES.find((example) => example.id === id)?.code ?? '')).join('\n');

  it('show what their descriptions claim', async () => {
    const order = (await outputOf('event-loop')).split('\n').map((line) => line[0]);
    expect(order).toEqual(['1', '2', '3', '4', '5']);

    expect(await outputOf('cache-stampede')).toContain('1 database query');

    const [ring = 0, remainder = 0] = [
      ...(await outputOf('consistent-hashing')).matchAll(/(\d+)%/g),
    ].map(([, share]) => Number(share));
    expect(ring).toBeLessThan(35);
    expect(remainder).toBeGreaterThan(65);

    const breaker = await outputOf('circuit-breaker');
    expect(breaker).toContain('After a wait: paid');
    expect(breaker).toContain('reached the service: 4');
  });
});

describe.each(EXERCISES)('exercise: $name', (exercise) => {
  it('is solved by its solution, and not by its starting code', async () => {
    expect(await passed(exercise.solution, exercise)).toBe(exercise.cases.length);
    expect(await passed(exercise.start, exercise)).toBe(0);
  });
});

it.each([
  [
    'percentile',
    'function percentile(times, p) { return times.sort()[Math.ceil(p / 100 * times.length) - 1]; }',
  ],
  [
    'retry-delays',
    'const retryDelays = (n, base) => Array.from({ length: n }, (_, i) => base * 2 ** i);',
  ],
  [
    'rate-limiter',
    'const allowRequests = (times, limit, ms) => times.map((now, i) => times.slice(0, i).filter((t) => t > now - ms).length < limit);',
  ],
  [
    'lru-cache',
    `function runCache(capacity, operations) {
      const cache = new Map(), out = [];
      for (const [kind, key, value] of operations) {
        if (kind === 'get') out.push(cache.get(key) ?? null);
        else { cache.set(key, value); if (cache.size > capacity) cache.delete(cache.keys().next().value); }
      }
      return out;
    }`,
  ],
])('%s catches the usual mistake', async (id, code) => {
  const exercise = EXERCISES.find((item) => item.id === id);
  if (!exercise) throw new Error('No such exercise');
  expect(await passed(code, exercise)).toBeLessThan(exercise.cases.length);
});

describe('drafts', () => {
  it('keeps the newest, forgets on request, and drops junk', () => {
    let drafts = EMPTY_DRAFTS;
    for (let index = 0; index < MAX_DRAFTS + 5; index += 1)
      drafts = withDraft(drafts, `p${index}`, 'x');
    expect(Object.keys(drafts.code)).toHaveLength(MAX_DRAFTS);
    expect(drafts.code.p0).toBeUndefined();
    expect(withDraft(drafts, 'p10', null).code.p10).toBeUndefined();
    expect(parseDrafts(JSON.stringify(drafts))).toEqual(drafts);
    expect(parseDrafts('{"v":1,"code":{"a":4,"b":"ok"}}').code).toEqual({ b: 'ok' });
    for (const junk of [null, 'x', '[]', '{"v":2}'])
      expect(parseDrafts(junk)).toEqual(EMPTY_DRAFTS);
  });
});
