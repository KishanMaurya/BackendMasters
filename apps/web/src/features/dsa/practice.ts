import type { DsaProblemDetail } from '@backendmasters/shared';
import type { Program, Variant } from '../playground/program';
import type { TestCase } from '../playground/protocol';

/**
 * Turns a stored problem into an exercise: the signature comes from its solution, and the checks
 * from its examples. Problems are written for people, so anything that can't be read with
 * certainty is left out, and a problem with nothing left simply has no exercise.
 */

/** Splits at commas that aren't inside brackets or quotes. */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quoted = false;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index] ?? '';
    if (quoted) {
      if (char === '\\') index += 1;
      else if (char === '"') quoted = false;
    } else if (char === '"') quoted = true;
    else if ('([{<'.includes(char)) depth += 1;
    else if (')]}>'.includes(char)) depth -= 1;
    else if (char === ',' && depth === 0) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Reads "nums = [2, 7], target = 9". Null unless every value is valid JSON. */
export function parseInput(input: string): Map<string, unknown> | null {
  const values = new Map<string, unknown>();
  for (const part of splitTopLevel(input)) {
    const match = /^([A-Za-z_$][\w$]*)\s*=\s*([\s\S]+)$/.exec(part);
    if (!match?.[1] || !match[2]) return null;
    try {
      values.set(match[1], JSON.parse(match[2]));
    } catch {
      return null;
    }
  }
  return values.size > 0 ? values : null;
}

interface Signature {
  name: string;
  parameters: string[];
  /** The code up to and including the opening brace of the function. */
  opening: string;
}

const FUNCTION = /^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^()]*)\)([^\n]*)\{[ \t]*$/gm;

/** The function whose parameters are exactly the names given in the examples. */
export function findSignature(source: string, names: readonly string[]): Signature | null {
  for (const match of source.matchAll(FUNCTION)) {
    const [opening, name = '', list = '', returns = ''] = match;
    const parameters = splitTopLevel(list).map((item) => /^[\w$]+/.exec(item)?.[0] ?? '');
    const matches =
      parameters.length === names.length && names.every((item) => parameters.includes(item));
    // A function that returns nothing changes its input instead, which isn't checked here.
    if (matches && !/:\s*void\b/.test(returns)) return { name, parameters, opening };
  }
  return null;
}

const starter = (opening: string) => `${opening}\n  // Write your solution here.\n}\n`;

export function practiceProgram(
  problem: Pick<DsaProblemDetail, 'slug' | 'examples' | 'solutions'>,
): Program | null {
  const examples = problem.examples.flatMap(({ input, output }) => {
    const values = parseInput(input);
    if (!values) return [];
    try {
      return [{ label: input, values, expected: JSON.parse(output) as unknown }];
    } catch {
      return [];
    }
  });
  const names = [...(examples[0]?.values.keys() ?? [])];
  const typescript = findSignature(problem.solutions.typescript, names);
  const javascript = findSignature(problem.solutions.javascript, names);
  // The checks call one function by name, so both versions have to agree on it.
  if (!typescript || !javascript || typescript.name !== javascript.name) return null;
  if (typescript.parameters.join() !== javascript.parameters.join()) return null;

  const cases = examples.flatMap(({ label, values, expected }): TestCase[] => {
    if (!typescript.parameters.every((name) => values.has(name))) return [];
    return [{ label, args: typescript.parameters.map((name) => values.get(name)), expected }];
  });
  if (cases.length === 0) return null;

  const variants: [Variant, Variant] = [
    { id: 'javascript', label: 'JavaScript', code: starter(javascript.opening) },
    { id: 'typescript', label: 'TypeScript', code: starter(typescript.opening) },
  ];
  return {
    id: `dsa:${problem.slug}`,
    variants,
    tests: { functionName: typescript.name, cases },
  };
}
