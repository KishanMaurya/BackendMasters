import type { Term } from '../term';

export const CONCURRENCY: readonly Term[] = [
  {
    slug: 'race-condition',
    name: 'Race condition',
    aka: 'lost update, check then act',
    definition:
      'A bug where the result depends on which of two things happens first, so it comes and goes.',
    example:
      'Two requests read a stock of 1, both see it’s available, and both sell it. `UPDATE ... SET stock = stock - 1 WHERE stock > 0` checks and changes in one step.',
    related: ['atomic-operation', 'mutex', 'optimistic-locking'],
  },
  {
    slug: 'deadlock',
    name: 'Deadlock',
    definition:
      'Two tasks each holding what the other needs, so neither can go on until one is stopped.',
    example:
      'One transfer locks account A then B, while another locks B then A. Always locking the lower account number first makes it impossible.',
    related: ['mutex', 'transaction', 'timeout'],
  },
  {
    slug: 'mutex',
    name: 'Mutex',
    aka: 'lock, critical section',
    definition: 'A lock that lets one thread at a time run a piece of code.',
    example:
      'A Go map isn’t safe to write from several goroutines, so each write goes between `mu.Lock()` and `mu.Unlock()`.',
    related: ['deadlock', 'race-condition', 'distributed-lock'],
    link: { label: 'Go quiz', href: '/practice/go' },
  },
  {
    slug: 'atomic-operation',
    name: 'Atomic operation',
    definition: 'One that nothing else can interrupt or see half finished.',
    example:
      '`count++` is three steps: read, add and write, so threads can lose updates. Java’s `AtomicInteger.incrementAndGet()` and Redis’s `INCR` do it in one.',
    related: ['race-condition', 'mutex'],
  },
  {
    slug: 'event-loop',
    name: 'Event loop',
    aka: 'microtask, non-blocking I/O',
    definition:
      'One thread that runs short pieces of code in turn, and handles other work while it waits for the network or disk.',
    example:
      'A Node.js server can hold thousands of open connections, but parsing one 200 MB JSON file freezes all of them until it’s done.',
    related: ['starvation', 'throughput'],
    link: { label: 'Step through one in the playground', href: '/playground#event-loop' },
  },
  {
    slug: 'starvation',
    name: 'Starvation',
    definition: 'Work that never gets its turn, because other work keeps going first.',
    example:
      'Low-priority jobs wait as long as there’s any high-priority one. Raising a job’s priority as it waits makes sure that it runs in the end.',
    related: ['event-loop', 'deadlock', 'bulkhead'],
  },
];
