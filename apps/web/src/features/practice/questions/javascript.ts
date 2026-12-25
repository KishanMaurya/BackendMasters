import type { TopicQuestions } from '../question';

export const JAVASCRIPT: TopicQuestions = {
  junior: [
    {
      id: 'typeof-null',
      ask: 'What does `typeof null` return?',
      answer: "`'object'`",
      wrong: ["`'null'`", "`'undefined'`", "`'number'`"],
      why: 'It’s a mistake from the first version of JavaScript that too much code now relies on. Check for null with `value === null`.',
    },
    {
      id: 'strict-equality',
      ask: 'What does `===` do differently from `==`?',
      answer: 'It never converts types before comparing',
      wrong: [
        'It compares objects by what’s inside them',
        'It treats `NaN` as equal to itself',
        'It ignores upper and lower case',
      ],
      why: "`==` converts first, so `0 == ''` is true. Neither compares the contents of objects, and `NaN` isn’t equal to itself with either.",
    },
    {
      id: 'var-in-loop',
      ask: 'What does this `var` loop print?',
      code: 'for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}',
      answer: '3, 3, 3',
      wrong: ['0, 1, 2', '2, 2, 2', '1, 2, 3'],
      why: '`var` makes one `i` for the whole loop, and it’s 3 by the time the callbacks run. `let` makes a new `i` each time round, which prints 0, 1, 2.',
    },
    {
      id: 'const',
      ask: 'What does `const` stop you doing to a variable?',
      answer: 'Assigning it again',
      wrong: [
        'Changing the object it holds',
        'Reading it from an inner function',
        'Declaring it inside a block',
      ],
      why: 'Only the variable is fixed. An object or array in it can still change, unless you freeze it with `Object.freeze`.',
    },
  ],
  mid: [
    {
      id: 'microtask-order',
      ask: 'In what order do these logs, a timer and a promise print?',
      code: "console.log('a');\nsetTimeout(() => console.log('b'), 0);\nPromise.resolve().then(() => console.log('c'));\nconsole.log('d');",
      answer: 'a, d, c, b',
      wrong: ['a, b, c, d', 'a, d, b, c', 'a, c, d, b'],
      why: 'The synchronous code finishes first. Promise callbacks are microtasks, and all of them run before the next timer.',
    },
    {
      id: 'sequential-await',
      ask: 'Three independent requests take 200 ms each. How long does awaiting them one after another take, and what fixes it?',
      answer: 'About 600 ms; start them together with `Promise.all`',
      wrong: [
        'About 200 ms; `await` already runs them together',
        'About 600 ms; put each one inside a `setTimeout`',
        'About 200 ms; it’s only slower inside a `for` loop',
      ],
      why: '`await` pauses the function, so the second request doesn’t start until the first has finished. Started together, they take about as long as the slowest.',
    },
    {
      id: 'default-sort',
      ask: 'What does `[10, 9, 1].sort()` return?',
      answer: '`[1, 10, 9]`',
      wrong: ['`[1, 9, 10]`', '`[10, 9, 1]`', '`[9, 10, 1]`'],
      why: 'Without a comparison, `sort` compares items as text, and "10" comes before "9". Pass `(a, b) => a - b` for numbers.',
    },
  ],
  senior: [
    {
      id: 'closure-memory',
      ask: 'Why can a small callback keep a large object in memory?',
      answer: 'Its closure can still reach the outer variables',
      wrong: [
        'Callbacks are never garbage collected',
        'Functions copy every variable they can see',
        'The event loop holds values until the program exits',
      ],
      why: 'While something holds the callback, such as an event listener or a timer, what it closes over stays too. Remove the listener, or don’t capture the large object.',
    },
    {
      id: 'promise-all-rejects',
      ask: 'One promise in `Promise.all` rejects. What happens to the others?',
      answer: 'They keep running, and their results are ignored',
      wrong: [
        'They’re cancelled straight away',
        'They’re started again until all succeed',
        'They reject with the same error',
      ],
      why: 'Promises can’t be cancelled. To stop the work, pass an `AbortSignal` to each one. To collect every outcome, use `Promise.allSettled`.',
    },
    {
      id: 'microtask-starvation',
      ask: 'How can code that only awaits resolved promises still freeze a server?',
      answer: 'Microtasks all run before the next timer or I/O event',
      wrong: [
        'Each promise starts a thread until none are left',
        'Resolved promises block until the network answers',
        'Every `await` runs the garbage collector',
      ],
      why: 'A loop that awaits resolved values never lets the event loop move on, so requests wait. Break up long work with `setImmediate`, or move it to a worker.',
    },
  ],
};
