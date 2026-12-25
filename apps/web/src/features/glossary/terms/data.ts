import type { Term } from '../term';

export const DATA: readonly Term[] = [
  {
    slug: 'transaction',
    name: 'Transaction',
    aka: 'ACID, atomicity, durability',
    definition:
      'A group of changes that all happen or none do. ACID names what a database promises about them: atomicity, consistency, isolation and durability.',
    example:
      'A transfer takes ₹500 from one account and adds it to another. If the server crashes in between, neither change is kept.',
    related: ['isolation-level', 'write-ahead-log', 'saga'],
    link: { label: 'SQL quiz', href: '/practice/sql' },
  },
  {
    slug: 'isolation-level',
    name: 'Isolation level',
    aka: 'read committed, repeatable read, serializable',
    definition:
      'How much transactions running at the same time can see of each other. Stricter levels prevent more surprises, but make more transactions wait or retry.',
    example:
      'Under read committed, a report that reads the same total twice can get two answers. Under repeatable read, it sees one snapshot throughout.',
    related: ['transaction', 'race-condition', 'optimistic-locking'],
    link: { label: 'PostgreSQL quiz', href: '/practice/postgresql' },
  },
  {
    slug: 'index',
    name: 'Index',
    aka: 'B-tree, composite index',
    definition:
      'A sorted copy of some columns that lets the database find rows without reading the whole table. Every index makes writes a little slower.',
    example:
      'An index on `(customer_id, created_at)` finds one customer’s latest orders at once. It doesn’t help a search by `created_at` alone, because that isn’t its first column.',
    related: ['n-plus-one', 'cursor-pagination'],
    link: { label: 'PostgreSQL quiz', href: '/practice/postgresql' },
  },
  {
    slug: 'n-plus-one',
    name: 'N+1 queries',
    definition:
      'Running one query for a list, then another for every item in it. It’s easy to miss, because each query is fast.',
    example:
      'Loading 50 posts and then each post’s author runs 51 queries. One join, or a single `WHERE id = ANY(...)`, needs one or two.',
    related: ['index', 'latency'],
  },
  {
    slug: 'connection-pool',
    name: 'Connection pool',
    definition:
      'A set of open database connections that requests share, because opening one is slow and a database can only handle so many.',
    example:
      'Twenty servers with a pool of 20 want 400 connections, but the database allows 100. Smaller pools, or a proxy such as PgBouncer, fix it.',
    related: ['bottleneck', 'bulkhead'],
  },
  {
    slug: 'replication',
    name: 'Replication',
    aka: 'read replica, primary, follower',
    definition:
      'Keeping copies of the same data on several machines, to survive losing one and to share reads between them.',
    example:
      'One primary takes all the writes, and three replicas serve the product pages. Replicas don’t make writes faster: each one has to apply them all.',
    related: ['replication-lag', 'failover', 'sharding'],
    link: { label: 'Add replicas in the lab', href: '/lab#news-feed' },
  },
  {
    slug: 'replication-lag',
    name: 'Replication lag',
    aka: 'read your own writes',
    definition: 'How far a replica is behind the primary.',
    example:
      'Someone changes their name, the page reloads from a replica 300 ms behind, and the old name is back. Reading from the primary just after a write avoids it.',
    related: ['replication', 'eventual-consistency'],
  },
  {
    slug: 'partitioning',
    name: 'Partitioning',
    definition:
      'Splitting data into parts by a key. The parts can be on one machine, as in PostgreSQL tables, or spread across many, as in Kafka.',
    example:
      'An events table has one partition a month. Deleting last year’s data means dropping 12 partitions, not deleting millions of rows.',
    related: ['sharding', 'hot-key'],
  },
  {
    slug: 'sharding',
    name: 'Sharding',
    aka: 'shard key',
    definition:
      'Partitioning across machines, so each holds only some of the rows and writes are shared between them.',
    example:
      'Orders are sharded by customer. One customer’s orders are a single fast query, but “all orders today” now has to ask every shard.',
    related: ['partitioning', 'consistent-hashing', 'hot-key'],
  },
  {
    slug: 'write-ahead-log',
    name: 'Write-ahead log',
    aka: 'WAL, redo log',
    definition:
      'A file that every change is added to before the data itself is updated, so it can be replayed after a crash.',
    example:
      'PostgreSQL confirms a commit once its log is on disk. After a power cut, it replays the log, and replicas are fed from the same one.',
    related: ['transaction', 'replication'],
  },
  {
    slug: 'optimistic-locking',
    name: 'Optimistic locking',
    aka: 'version column, compare and swap',
    definition:
      'Not locking a row, but checking when you save that nobody changed it since you read it.',
    example:
      '`UPDATE articles SET ..., version = 8 WHERE id = 1 AND version = 7`. If no row matches, somebody else saved first, so ask the user to reload.',
    related: ['race-condition', 'mutex', 'isolation-level'],
  },
];
