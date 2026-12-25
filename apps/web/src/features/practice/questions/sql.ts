import type { TopicQuestions } from '../question';

export const SQL: TopicQuestions = {
  junior: [
    {
      id: 'left-join',
      ask: 'What does a `LEFT JOIN` return for a left row with no match?',
      answer: 'The row, with `NULL` in the right-hand columns',
      wrong: [
        'Nothing, because the row is dropped',
        'The row, with the right table’s default values',
        'An error, unless the column is indexed',
      ],
      why: 'An `INNER JOIN` would drop it. A `WHERE` on a right-hand column can drop it again by accident, so put that condition in the `ON`.',
    },
    {
      id: 'having',
      ask: 'Which clause filters groups after `GROUP BY`?',
      answer: '`HAVING`',
      wrong: ['`WHERE`', '`ORDER BY`', '`DISTINCT`'],
      why: '`WHERE` filters rows before they’re grouped, so it can’t see `COUNT(*)`. Filter as much as you can in `WHERE`, because there’s less to group.',
    },
    {
      id: 'is-null',
      ask: 'How do you find the rows where `deleted_at` is null?',
      answer: '`WHERE deleted_at IS NULL`',
      wrong: [
        '`WHERE deleted_at = NULL`',
        "`WHERE deleted_at = ''`",
        '`WHERE NOT EXISTS deleted_at`',
      ],
      why: '`NULL` means unknown, so `= NULL` is never true, even for a null. The query runs without an error and returns nothing.',
    },
    {
      id: 'injection',
      ask: 'What reliably stops SQL injection?',
      answer: 'Passing values as query parameters',
      wrong: [
        'Escaping quotes by hand',
        'Checking the input before it leaves the browser',
        'Hiding database errors from users',
      ],
      why: 'Parameters travel separately from the query, so they can’t become part of it. Browser checks are skipped by anyone who calls your API directly.',
    },
  ],
  mid: [
    {
      id: 'count-column',
      ask: 'How does `COUNT(email)` differ from `COUNT(*)`?',
      answer: 'It skips rows where `email` is null',
      wrong: [
        'It counts each address only once',
        'It’s always faster',
        'It counts rows with an empty `email` as nulls',
      ],
      why: '`COUNT(*)` counts rows. For different addresses, use `COUNT(DISTINCT email)`.',
    },
    {
      id: 'n-plus-one',
      ask: 'You load 50 orders, then run a query for each one’s customer. What is this called?',
      answer: 'The N+1 problem',
      wrong: ['A cross join', 'A full table scan', 'A phantom read'],
      why: 'That’s 51 round trips. Use a join, or one more query with `WHERE id IN (…)`. ORMs that load relations lazily make it easy to miss.',
    },
    {
      id: 'window-functions',
      ask: 'What can a window function do that `GROUP BY` can’t?',
      answer: 'Add a total to each row and keep every row',
      wrong: [
        'Add up values that come from more than one table',
        'Filter rows before they’re read',
        'Return groups in sorted order',
      ],
      why: '`SUM(amount) OVER (PARTITION BY customer_id)` puts the customer’s total next to each order. `GROUP BY` would leave one row for each customer.',
    },
  ],
  senior: [
    {
      id: 'offset-pagination',
      ask: 'Why does page 5,000 get slow with `OFFSET`, and what fixes it?',
      answer: 'It reads every earlier row; page from the last one seen',
      wrong: [
        'It locks every earlier page; use a transaction',
        'It sorts in the client; sort in the query instead',
        'It holds all pages in memory; use `DISTINCT`',
      ],
      why: '`WHERE (created_at, id) < (…) ORDER BY created_at DESC, id DESC LIMIT 20` goes straight to the place with an index. It also doesn’t skip or repeat rows when new ones arrive.',
    },
    {
      id: 'double-booking',
      ask: 'Two requests both check that a seat is free, then both book it. What’s the most reliable fix?',
      answer: 'A unique constraint on the seat',
      wrong: [
        'Checking again just before booking',
        'Checking against a read replica',
        'Doing the check in the application’s memory',
      ],
      why: 'Any check leaves a gap before the write. The database can refuse the second booking no matter who asks, and your code turns that error into “already taken”.',
    },
    {
      id: 'not-in-null',
      ask: 'What does `WHERE id NOT IN (SELECT manager_id FROM staff)` return if one `manager_id` is null?',
      answer: 'No rows',
      wrong: ['Every row', 'The same rows as `NOT EXISTS`', 'Only the row with the null'],
      why: 'Comparing with null gives unknown, so no row can be proved absent from the list. Use `NOT EXISTS`, which handles nulls the way you’d expect.',
    },
  ],
};
