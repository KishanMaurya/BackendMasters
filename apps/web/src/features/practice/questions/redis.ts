import type { TopicQuestions } from '../question';

export const REDIS: TopicQuestions = {
  junior: [
    {
      id: 'in-memory',
      ask: 'Where does Redis keep its data while it’s running?',
      answer: 'In memory',
      wrong: [
        'On disk, with an index in memory',
        'In the database it caches',
        'In the client library',
      ],
      why: 'That’s why it answers in well under a millisecond, and why the data has to fit in memory. It can also write to disk, so it can recover after a restart.',
    },
    {
      id: 'set-ex',
      ask: 'What does `SET session:9 abc EX 3600` do?',
      answer: 'Stores the value for an hour',
      wrong: [
        'Stores the value for 3,600 milliseconds',
        'Stores it only if the key already exists',
        'Stores it after a delay of an hour',
      ],
      why: '`EX` is in seconds and `PX` in milliseconds. A later plain `SET` on the same key removes the expiry, unless you add `KEEPTTL`.',
    },
    {
      id: 'leaderboard',
      ask: 'Which Redis structure suits a leaderboard?',
      answer: 'A sorted set',
      wrong: ['A list', 'A hash', 'A set'],
      why: 'It keeps members ordered by score as you update them. `ZRANGE … REV` reads the top ten, and `ZREVRANK` gives one player’s place, without sorting anything.',
    },
    {
      id: 'cache-aside',
      ask: 'What is the cache-aside pattern?',
      answer: 'Check the cache, and fill it from the database on a miss',
      wrong: [
        'Write to the cache, and copy to the database later',
        'Keep a second cache in case the first one fails',
        'Load the whole database into the cache at startup',
      ],
      why: 'The application does the work, and only what’s asked for is cached. After a write, delete the key, or set an expiry you can live with.',
    },
  ],
  mid: [
    {
      id: 'keys-command',
      ask: 'Why is `KEYS *` dangerous in production?',
      answer: 'Every other command waits while it scans',
      wrong: [
        'It removes expired keys as it goes',
        'It resets the expiry on every key',
        'It copies every key’s value to the client',
      ],
      why: 'Redis runs commands one at a time, and this one looks at every key. `SCAN` does the same work in small steps.',
    },
    {
      id: 'aof-everysec',
      ask: 'With `appendfsync everysec`, what can a crash lose?',
      answer: 'About the last second of writes',
      wrong: [
        'Nothing that was confirmed',
        'Everything since the last snapshot',
        'Only the keys with an expiry',
      ],
      why: 'Writes are confirmed before they’re safely on disk. `always` closes the gap but is much slower. If losing a second matters, keep the truth in a database.',
    },
    {
      id: 'incr',
      ask: 'What does `INCR` do safely that `GET` followed by `SET` can’t?',
      answer: 'Count correctly with many clients at once',
      wrong: [
        'Count past the largest number a client can hold',
        'Keep the count after a restart',
        'Set an expiry on the counter',
      ],
      why: 'It’s one command, so nothing can happen in the middle. With `GET` and `SET`, two clients can read 5 and both write 6.',
    },
  ],
  senior: [
    {
      id: 'stampede',
      ask: 'A popular key expires, and a thousand requests miss at once. What protects the database?',
      answer: 'Letting only one request rebuild it',
      wrong: [
        'Giving every popular key the same expiry',
        'Adding a read replica of Redis',
        'Turning persistence off',
      ],
      why: 'The others wait, or get the old value for a moment longer. Adding some randomness to expiry times also stops many keys going at the same instant.',
    },
    {
      id: 'lock-release',
      ask: 'Why is it unsafe to release a Redis lock with a plain `DEL`?',
      answer: 'It may have expired and now be someone else’s',
      wrong: [
        '`DEL` doesn’t work on keys with an expiry',
        '`DEL` only takes effect at the next snapshot',
        'Other clients can’t see the key until it’s gone',
      ],
      why: 'Store a random value when you take the lock, and delete it only if the value is still yours, in one step with a Lua script.',
    },
    {
      id: 'hash-tags',
      ask: 'In a Redis Cluster, why name keys `{user:9}:cart` and `{user:9}:orders`?',
      answer: 'So both keys are in the same slot',
      wrong: [
        'So the user’s id is hidden from logs',
        'So both keys expire together',
        'So they’re stored as one hash',
      ],
      why: 'Only the part in braces decides the slot. Commands, transactions and scripts that touch several keys need them all in one slot. One huge tag makes a hot node, though.',
    },
  ],
};
