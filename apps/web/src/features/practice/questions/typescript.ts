import type { TopicQuestions } from '../question';

export const TYPESCRIPT: TopicQuestions = {
  junior: [
    {
      id: 'types-at-runtime',
      ask: 'What happens to TypeScript’s types when the program runs?',
      answer: 'They’re gone, removed at compile time',
      wrong: [
        'They’re checked again each time a function is called',
        'They can be read with `typeof`',
        'They become classes you can inspect',
      ],
      why: 'So a type can’t check data from outside. Validate request bodies and API responses with real code, such as a schema library.',
    },
    {
      id: 'unknown-vs-any',
      ask: 'How does `unknown` differ from `any`?',
      answer: 'You must narrow it before you can use it',
      wrong: [
        'It can only ever hold `null` or `undefined`',
        'It turns off checking for that value',
        'It’s an older name for the same thing',
      ],
      why: 'Both accept every value. `any` then lets you do anything with it, unchecked, while `unknown` makes you prove what it is first.',
    },
    {
      id: 'optional-property',
      ask: 'What does the `?` mean in `interface User { name?: string }`?',
      answer: 'The property may be missing',
      wrong: [
        'The property may be any type',
        'The property can’t be changed',
        'The property is checked at runtime',
      ],
      why: 'Reading it gives `string | undefined`, so the compiler makes you handle the missing case.',
    },
    {
      id: 'strict-null',
      ask: 'In strict mode, what must you do before reading `.length` on a `string | null`?',
      answer: 'Check that it isn’t `null`',
      wrong: [
        'Convert it with `String()`',
        'Nothing, since `null` has a length of 0',
        'Declare it with `let`',
      ],
      why: 'After `if (value !== null)`, the compiler knows it’s a string. `String(null)` would give you the text "null", which is a different bug.',
    },
  ],
  mid: [
    {
      id: 'discriminated-union',
      ask: "What makes `{ kind: 'ok'; data: User } | { kind: 'error'; message: string }` safe to switch on?",
      answer: 'The literal `kind` narrows each branch',
      wrong: [
        'TypeScript checks `kind` while the program runs',
        'Both members have the same number of fields',
        'The compiler merges both shapes into one',
      ],
      why: 'This is a discriminated union. In the `ok` branch only `data` exists, so you can’t read a result that isn’t there.',
    },
    {
      id: 'type-assertion',
      ask: 'What does `value as User` check when the program runs?',
      answer: 'Nothing at all',
      wrong: [
        'That every required field is there',
        'That it’s an instance of `User`',
        'That it isn’t `null`',
      ],
      why: 'It tells the compiler to trust you. If you’re wrong, the failure turns up later, somewhere else. Prefer narrowing or validating.',
    },
    {
      id: 'partial',
      ask: 'Which built-in type describes an update that may contain any of `User`’s fields?',
      answer: '`Partial<User>`',
      wrong: ['`Required<User>`', '`Readonly<User>`', '`Record<User, string>`'],
      why: "`Partial` makes every property optional. Combine it with `Omit` to leave out fields that must never be updated, such as `Partial<Omit<User, 'id'>>`.",
    },
  ],
  senior: [
    {
      id: 'exhaustive-switch',
      ask: 'How do you make the compiler complain when a `switch` misses a new union member?',
      answer: 'Assign the value to a `never` in the default branch',
      wrong: [
        'Return `undefined` from the default branch',
        'Mark every member of the union as `readonly`',
        'Cast the value to `any` in the default branch',
      ],
      why: 'When every case is handled, nothing is left and the type is `never`. A new member isn’t assignable to `never`, so the build fails exactly where it’s missing.',
    },
    {
      id: 'keyof-generic',
      ask: "What type does `get({ id: 7, name: 'Ada' }, 'name')` return?",
      code: 'function get<T, K extends keyof T>(obj: T, key: K) {\n  return obj[key];\n}',
      answer: '`string`',
      wrong: ['`string | number`', '`unknown`', '`keyof T`'],
      why: "`K` is inferred as exactly `'name'`, so `T[K]` is the type of that one property. With `key: keyof T` instead, it would be `string | number`.",
    },
    {
      id: 'satisfies',
      ask: 'What does `value satisfies Config` give you that `const value: Config` doesn’t?',
      answer: 'It’s checked, but keeps its narrower type',
      wrong: [
        'It’s checked again when the program runs',
        'Every property becomes read-only',
        'Missing optional properties are filled in',
      ],
      why: 'An annotation widens the value to `Config`. `satisfies` checks it and leaves the exact keys and literals known, which suits lookup tables.',
    },
  ],
};
