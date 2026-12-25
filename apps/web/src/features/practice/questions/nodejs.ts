import type { TopicQuestions } from '../question';

export const NODEJS: TopicQuestions = {
  junior: [
    {
      id: 'threads',
      ask: 'By default, how many threads run your JavaScript in one Node.js process?',
      answer: 'One',
      wrong: ['One for each request', 'One for each CPU core', 'Four'],
      why: 'Node.js handles many requests by never waiting on I/O, not by using many threads. The four you may have heard of are libuv’s, and they don’t run your JavaScript.',
    },
    {
      id: 'env-strings',
      ask: 'PORT is set to 3000. What does `process.env.PORT` give you?',
      answer: "The string `'3000'`",
      wrong: ['The number `3000`', 'A promise for the value', '`undefined`, until you load it'],
      why: 'Environment variables are always text. `process.env.DEBUG = false` even stores the string "false", which is truthy.',
    },
    {
      id: 'lockfile',
      ask: 'What is `package-lock.json` for?',
      answer: 'Installing the exact same versions everywhere',
      wrong: [
        'Stopping other people from editing `package.json`',
        'Listing the packages your code imports',
        'Keeping copies of packages for offline use',
      ],
      why: '`package.json` allows ranges such as `^4.1.0`. The lockfile records which version was chosen, including packages your packages use. Commit it.',
    },
    {
      id: 'npm-ci',
      ask: 'What does `npm ci` do that `npm install` doesn’t?',
      answer: 'Installs exactly the lockfile, from scratch',
      wrong: [
        'Installs only development packages',
        'Updates every package to its newest version',
        'Runs the tests once it has finished',
      ],
      why: 'It deletes `node_modules` first, never changes the lockfile, and fails if the lockfile and `package.json` disagree. That’s what you want in a build.',
    },
  ],
  mid: [
    {
      id: 'sync-io',
      ask: 'Why does `fs.readFileSync` in a request handler hurt a busy server?',
      answer: 'Every other request waits until it finishes',
      wrong: [
        'It reads the file twice',
        'It opens a new thread for each request it receives',
        'It can’t read files larger than 1 MB',
      ],
      why: 'It blocks the only thread running JavaScript. It’s fine at startup, before the server takes traffic.',
    },
    {
      id: 'backpressure',
      ask: 'What is backpressure in streams?',
      answer: 'Slowing the source when the destination can’t keep up',
      wrong: [
        'Compressing data before it’s sent',
        'Sending data again after a write has failed',
        'Splitting a large file between several threads',
      ],
      why: 'Without it, unsent data piles up in memory. `pipeline()` handles it for you. With `write()`, stop when it returns false and wait for `drain`.',
    },
    {
      id: 'thread-pool',
      ask: 'What runs `fs` calls and `crypto.pbkdf2` in the background?',
      answer: 'libuv’s thread pool, four threads by default',
      wrong: [
        'A new process for each call',
        'The event loop, in between timers',
        'A worker thread you have to create',
      ],
      why: 'So a fifth slow hash waits for one of the first four. `UV_THREADPOOL_SIZE` changes the number. Network sockets don’t use the pool.',
    },
  ],
  senior: [
    {
      id: 'use-all-cores',
      ask: 'A Node.js server has one core at 100% and seven idle. What’s the simplest way to use the rest?',
      answer: 'Run a process per core and share the traffic',
      wrong: [
        'Set `UV_THREADPOOL_SIZE` to the number of cores',
        'Make every handler `async`',
        'Raise the memory limit',
      ],
      why: 'One process runs JavaScript on one core. Use the cluster module, or several containers behind a load balancer. `async` doesn’t move CPU work anywhere.',
    },
    {
      id: 'graceful-shutdown',
      ask: 'What should a server do when it receives `SIGTERM` during a deploy?',
      answer: 'Stop taking requests, finish current ones, then exit',
      wrong: [
        'Exit at once, so the new version can start',
        'Ignore it until every client has disconnected',
        'Restart its event loop and carry on',
      ],
      why: 'Exiting at once drops requests halfway. Waiting for ever gets the process killed, so set a time limit too, and close idle keep-alive connections.',
    },
    {
      id: 'heap-snapshots',
      ask: 'Memory climbs for hours and never falls after garbage collection. What do you compare to find the cause?',
      answer: 'Two heap snapshots taken some time apart',
      wrong: [
        'Two CPU profiles taken some time apart',
        'The size of `node_modules` in each release',
        'The response times of each endpoint',
      ],
      why: 'The objects that grew between the snapshots are the leak, and their retainers show what holds them. Common culprits are caches with no limit, and listeners never removed.',
    },
  ],
};
