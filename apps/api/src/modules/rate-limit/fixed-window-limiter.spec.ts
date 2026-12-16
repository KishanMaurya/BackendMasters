import { FixedWindowLimiter } from './fixed-window-limiter.js';

const RULE = { limit: 3, windowMs: 60_000 };

describe('FixedWindowLimiter', () => {
  it('allows up to the limit in a window, then says how long to wait', () => {
    const limiter = new FixedWindowLimiter();
    const t0 = 1_000_000;
    expect([1, 2, 3].map(() => limiter.hit('a', RULE, t0).allowed)).toEqual([true, true, true]);
    expect(limiter.hit('a', RULE, t0 + 15_000)).toEqual({
      allowed: false,
      retryAfterSeconds: 45,
    });
  });

  it('keeps keys apart and starts afresh when the window ends', () => {
    const limiter = new FixedWindowLimiter();
    for (let i = 0; i < 4; i += 1) limiter.hit('a', RULE, 0);
    expect(limiter.hit('b', RULE, 0).allowed).toBe(true);
    expect(limiter.hit('a', RULE, 59_999).allowed).toBe(false);
    expect(limiter.hit('a', RULE, 60_000).allowed).toBe(true);
  });

  it('never asks for less than a second', () => {
    const limiter = new FixedWindowLimiter();
    for (let i = 0; i < 3; i += 1) limiter.hit('a', RULE, 0);
    expect(limiter.hit('a', RULE, 59_900).retryAfterSeconds).toBe(1);
  });

  it('stays within its size, dropping expired and then the oldest windows', () => {
    const limiter = new FixedWindowLimiter(2);
    limiter.hit('old', RULE, 0);
    limiter.hit('b', RULE, 70_000);
    limiter.hit('c', RULE, 70_000);
    expect(limiter.size).toBe(2);
    limiter.hit('d', RULE, 70_000);
    expect(limiter.size).toBe(2);
    // "b" was the oldest left, so it starts afresh.
    for (let i = 0; i < 3; i += 1) expect(limiter.hit('b', RULE, 70_000).allowed).toBe(true);
  });
});
