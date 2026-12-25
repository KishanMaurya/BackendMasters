import { run } from '../playground/testing';
import { findSignature, parseInput, practiceProgram } from './practice';

const solutions = {
  javascript: 'function twoSum(nums, target) {\n  return [0, 1];\n}',
  typescript: 'function twoSum(nums: number[], target: number): number[] {\n  return [0, 1];\n}',
  java: '',
  go: '',
};
const examples = [
  { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
  { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' },
];

describe('parseInput', () => {
  it('reads named JSON values', () => {
    const values = parseInput('s = "a, b = [", grid = [["1","0"],["0"]], k = -2');
    expect([...(values ?? [])]).toEqual([
      ['s', 'a, b = ['],
      ['grid', [['1', '0'], ['0']]],
      ['k', -2],
    ]);
  });

  it.each(['[1, 2]', 'nums = [1, 2', "s = 'single'", 'head = 1 -> 2', ''])('refuses %j', (input) =>
    expect(parseInput(input)).toBeNull(),
  );
});

describe('findSignature', () => {
  it('skips helpers, and copes with commas inside types', () => {
    const source =
      'function swap(a: number[], i: number): void {\n}\n\nfunction find(graph: Map<string, number>, start: string): number {\n}';
    expect(findSignature(source, ['graph', 'start'])).toMatchObject({
      name: 'find',
      parameters: ['graph', 'start'],
    });
  });

  it('leaves out functions that change their input', () => {
    expect(findSignature('function sort(nums: number[]): void {\n}', ['nums'])).toBeNull();
  });
});

describe('practiceProgram', () => {
  it('builds a starting point and checks, without giving away the answer', async () => {
    const program = practiceProgram({ slug: 'two-sum', solutions, examples });
    expect(program?.variants.map(({ code }) => code)).toEqual([
      'function twoSum(nums, target) {\n  // Write your solution here.\n}\n',
      'function twoSum(nums: number[], target: number): number[] {\n  // Write your solution here.\n}\n',
    ]);
    expect(JSON.stringify(program)).not.toContain('return');
    const events = await run(solutions.typescript, program?.tests ?? null);
    expect(events.flatMap((event) => (event.type === 'case' ? [event.result.passed] : []))).toEqual(
      [true, false],
    );
  });

  it('keeps the examples it can read', () => {
    const mixed = [...examples, { input: 'the list above', output: '4' }];
    expect(practiceProgram({ slug: 'a', solutions, examples: mixed })?.tests?.cases).toHaveLength(
      2,
    );
  });

  it('gives up when it can’t be sure', () => {
    const none = (change: object) =>
      expect(practiceProgram({ slug: 'a', solutions, examples, ...change })).toBeNull();
    none({ examples: [] });
    none({ examples: [{ input: 'head = 1 -> 2', output: '2 -> 1' }] });
    none({ solutions: { ...solutions, javascript: 'class Solver {}' } });
    none({ solutions: { ...solutions, javascript: 'function other(nums, target) {\n}' } });
  });
});
