import { compile } from './compile';
import { lines, run } from './testing';
import { parseEvent, type Tests } from './protocol';
import { sandboxDocument } from './sandbox';

describe('running code', () => {
  it('prints values the way a console does', async () => {
    const events = await run(`
      console.log('plain', 1, -0, 10n, null, undefined);
      console.log(['a', 1], { a: 1, 'b-c': [true] }, new Map([['k', { v: 1 }]]), new Set([1]));
      class Point { constructor() { this.x = 1; } }
      const loop = { name: 'loop' }; loop.self = loop;
      console.log(new Point(), loop, () => 1, [], {});
      console.log(new Error('no'), new Uint8Array([1, 2]));
    `);
    expect(lines(events)).toEqual([
      'plain 1 -0 10n null undefined',
      '["a", 1] { a: 1, "b-c": [true] } Map(1) { "k" => { v: 1 } } Set(1) { 1 }',
      'Point { x: 1 } { name: "loop", self: [Circular] } [Function (anonymous)] [] {}',
      'Error: no Uint8Array [1, 2]',
    ]);
  });

  it('runs TypeScript, top-level await and timers, and waits for them', async () => {
    const events = await run(`
      interface User { name: string }
      enum Role { Admin = 'admin' }
      const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
      setTimeout(() => console.log('timer'), 20);
      await sleep(5);
      const user: User = { name: 'Ada' };
      console.log(user.name, Role.Admin);
      void sleep(1).then(() => sleep(1)).then(() => console.log('chained'));
      const id = setInterval(() => { console.log('tick'); clearInterval(id); }, 1);
    `);
    expect(lines(events)[0]).toBe('Ada admin');
    expect(lines(events).slice(1).sort()).toEqual(['chained', 'tick', 'timer']);
    expect(events.at(-1)).toEqual({ type: 'done' });
  });

  it('reports the reader’s own line for an error, keeping what came before', async () => {
    const events = await run(`type A = {\n  a: 1;\n};\nconsole.log('before');\nnull.x;`);
    expect(lines(events)).toEqual(['before']);
    expect(events.find(({ type }) => type === 'error')).toMatchObject({ line: 5 });
  });

  it('explains that packages can’t be imported', async () => {
    const events = await run(`import express from 'express';\nexpress();`);
    expect(events.find(({ type }) => type === 'error')).toMatchObject({
      text: expect.stringContaining('"express"') as string,
    });
  });

  it('stops printing at the limit', async () => {
    const events = await run('for (let i = 0; i < 50; i++) console.log(i);', null, 3);
    expect(lines(events)).toEqual(['0', '1', '2', 'Only the first 3 lines are shown.']);
  });
});

describe('checking a function', () => {
  const tests: Tests = {
    functionName: 'pair',
    cases: [
      { label: '1', args: [[1, 2]], expected: [1, 2] },
      { label: '2', args: [[3, 4]], expected: [3, 4] },
    ],
  };
  const results = async (source: string) =>
    (await run(source, tests)).flatMap((event) => (event.type === 'case' ? [event.result] : []));

  it('passes, fails, and says when only the order differs', async () => {
    expect((await results('const pair = (a) => a;')).map(({ passed }) => passed)).toEqual([
      true,
      true,
    ]);
    expect(await results('function pair(a) { return a[0] === 1 ? a.reverse() : "no"; }')).toEqual([
      { index: 0, passed: false, got: '[2, 1]', expected: '[1,2]', reordered: true },
      { index: 1, passed: false, got: '"no"', expected: '[3,4]', reordered: false },
    ]);
  });

  it('awaits async functions, and carries on after one throws', async () => {
    expect(
      (
        await results('async function pair(a) { if (a[0] === 1) throw new Error("x"); return a; }')
      ).map(({ passed, got }) => [passed, got]),
    ).toEqual([
      [false, 'Error: x'],
      [true, '[3, 4]'],
    ]);
  });

  it('says when the function is missing', async () => {
    const events = await run('const other = 1;', tests);
    expect(events.find(({ type }) => type === 'error')).toMatchObject({
      text: expect.stringContaining('pair') as string,
    });
  });
});

describe('compile', () => {
  it('gives the line of a syntax error', () => {
    expect(compile('const a = 1;\nconst = 2;')).toMatchObject({ ok: false, line: 2 });
  });

  it('refuses very long code', () => {
    expect(compile('a'.repeat(60_000))).toMatchObject({ ok: false });
  });
});

describe('the sandbox', () => {
  it('allows no network access of any kind', () => {
    const html = sandboxDocument();
    expect(html).toContain("default-src 'none'");
    expect(html).not.toMatch(/connect-src|https?:|\*;/);
  });

  it('ignores messages it doesn’t know', () => {
    for (const junk of [
      null,
      'done',
      {},
      { type: 'nope' },
      { type: 'output', level: 'x', text: 'a' },
    ])
      expect(parseEvent(junk)).toBeNull();
    expect(parseEvent({ type: 'output', level: 'log', text: 'a'.repeat(20_000) })).toMatchObject({
      text: 'a'.repeat(10_000),
    });
  });
});
