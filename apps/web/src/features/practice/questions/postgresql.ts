import type { TopicQuestions } from '../question';

export const POSTGRESQL: TopicQuestions = {
  junior: [
    {
      id: 'explain-analyze',
      ask: 'What does `EXPLAIN ANALYZE` do that `EXPLAIN` doesn’t?',
      answer: 'Runs the query and reports real times',
      wrong: [
        'Creates the indexes that are missing',
        'Updates the table’s statistics',
        'Shows the plan without running anything',
      ],
      why: 'Because it really runs, wrap an `UPDATE` or `DELETE` in a transaction and roll it back. Compare the estimated rows with the actual ones: a big gap explains many bad plans.',
    },
    {
      id: 'unique-index',
      ask: 'What does PostgreSQL create to enforce a `UNIQUE` constraint?',
      answer: 'A unique index',
      wrong: ['A trigger', 'A second table', 'A lock on the column'],
      why: 'So lookups on that column are already quick, and adding your own index to it is a waste. Foreign keys are different: the referencing column isn’t indexed for you.',
    },
    {
      id: 'returning',
      ask: 'What does `INSERT … RETURNING id` save you?',
      answer: 'A second query to find the new row’s id',
      wrong: ['Having to name the columns', 'Opening a transaction', 'Checking for duplicates'],
      why: 'It works with `UPDATE` and `DELETE` too, and can return any columns of the rows that changed.',
    },
    {
      id: 'jsonb',
      ask: 'When is `jsonb` a better choice than `json`?',
      answer: 'When you search or index inside it',
      wrong: [
        'When the order of keys matters',
        'When you need the exact text you were sent',
        'When you only ever store it and read it back',
      ],
      why: '`jsonb` is stored parsed, so it can use a GIN index. `json` keeps the original text, including key order and spaces, and parses it each time.',
    },
  ],
  mid: [
    {
      id: 'composite-index',
      ask: 'Which filter gets the least from an index on `(customer_id, created_at)`?',
      answer: '`created_at` on its own',
      wrong: [
        '`customer_id` on its own',
        '`customer_id` and `created_at` together',
        '`customer_id`, sorted by `created_at`',
      ],
      why: 'The index is sorted by customer first, so the dates you want are scattered all through it. Put columns you compare with `=` first, and the range or sort column last.',
    },
    {
      id: 'vacuum',
      ask: 'What does `VACUUM` clean up?',
      answer: 'Row versions that nobody can see any more',
      wrong: [
        'Indexes that no query has used for a while',
        'Rows past their expiry date',
        'Duplicate rows',
      ],
      why: 'An `UPDATE` writes a new version of the row and leaves the old one behind. A transaction left open for hours stops `VACUUM` removing them, and the table bloats.',
    },
    {
      id: 'connection-pooler',
      ask: 'Why put a pooler such as PgBouncer in front of PostgreSQL?',
      answer: 'Every connection is a process, so thousands are costly',
      wrong: [
        'PostgreSQL can only run one query at a time for each user',
        'It keeps the results of common queries',
        'It splits tables between several servers',
      ],
      why: 'Many clients then share a few real connections. In transaction mode, session features such as `SET` and session locks don’t carry over between transactions.',
    },
  ],
  senior: [
    {
      id: 'write-skew',
      ask: 'What can still go wrong at `REPEATABLE READ` in PostgreSQL?',
      answer: 'Write skew',
      wrong: ['Dirty reads', 'Non-repeatable reads', 'Phantom reads'],
      why: 'Two doctors each see that the other is on call, and both sign off. They changed different rows, so nothing conflicts. `SERIALIZABLE` catches it, and you retry the one that fails.',
    },
    {
      id: 'index-concurrently',
      ask: 'How do you add an index to a busy table without blocking writes?',
      answer: '`CREATE INDEX CONCURRENTLY`',
      wrong: [
        '`CREATE INDEX` inside a transaction',
        '`REINDEX TABLE`',
        '`CREATE INDEX` after `LOCK TABLE`',
      ],
      why: 'It takes longer and can’t run inside a transaction. If it fails, it leaves an invalid index behind that you have to drop.',
    },
    {
      id: 'skip-locked',
      ask: 'Several workers take jobs from one table. What stops them waiting for each other?',
      answer: '`FOR UPDATE SKIP LOCKED`',
      wrong: ['`FOR SHARE`', '`LOCK TABLE jobs`', '`ORDER BY random()`'],
      why: 'Each worker locks the first job nobody else has, and passes over the rest. It makes PostgreSQL a good job queue until the volume is very high.',
    },
  ],
};
