/** What can be practised. Questions for each are in ./questions, and bank.ts joins them up. */
export interface PracticeTopic {
  slug: string;
  name: string;
  /** What its questions cover, for the page and for search results. */
  covers: string;
  /** Article tags that teach it, in any track. */
  tags: readonly string[];
  /** Its name in the interview question bank. */
  technology: string;
  /** Something to do with it on this site. */
  tryIt?: { label: string; href: string };
}

export const TOPICS = [
  {
    slug: 'javascript',
    name: 'JavaScript',
    covers: 'Equality, closures, the event loop and promises.',
    tags: ['JavaScript'],
    technology: 'JavaScript',
    tryIt: { label: 'Event loop order, in the playground', href: '/playground#event-loop' },
  },
  {
    slug: 'typescript',
    name: 'TypeScript',
    covers: 'Narrowing, unions, generics, and what types can’t do.',
    tags: ['TypeScript'],
    technology: 'TypeScript',
    tryIt: { label: 'Write some, in the playground', href: '/playground' },
  },
  {
    slug: 'nodejs',
    name: 'Node.js',
    covers: 'The event loop, streams, npm, shutdown and memory leaks.',
    tags: ['Node.js'],
    technology: 'Node.js',
    tryIt: { label: 'Retry with jitter, in the playground', href: '/playground#retry-with-jitter' },
  },
  {
    slug: 'java',
    name: 'Java',
    covers: 'Equality, collections, threads, locks and garbage collection.',
    tags: ['Java'],
    technology: 'Java',
  },
  {
    slug: 'go',
    name: 'Go',
    covers: 'Goroutines, channels, errors, slices and context.',
    tags: ['Go'],
    technology: 'Go',
  },
  {
    slug: 'sql',
    name: 'SQL',
    covers: 'Joins, nulls, grouping, pagination and double bookings.',
    tags: ['SQL', 'Transactions and isolation'],
    technology: 'SQL',
  },
  {
    slug: 'postgresql',
    name: 'PostgreSQL',
    covers: 'Query plans, indexes, vacuum, isolation and job queues.',
    tags: ['PostgreSQL', 'Database indexing', 'Connection pooling'],
    technology: 'PostgreSQL',
  },
  {
    slug: 'redis',
    name: 'Redis',
    covers: 'Data structures, caching, persistence and locks.',
    tags: ['Redis', 'Caching'],
    technology: 'Redis',
    tryIt: { label: 'Cache stampede, in the playground', href: '/playground#cache-stampede' },
  },
  {
    slug: 'kafka',
    name: 'Kafka',
    covers: 'Partitions, consumer groups, ordering and delivery.',
    tags: ['Kafka', 'Message queues', 'Event-driven architecture'],
    technology: 'Kafka',
    tryIt: { label: 'Flash sale, in the lab', href: '/lab#flash-sale' },
  },
  {
    slug: 'aws',
    name: 'AWS',
    covers: 'IAM, S3, Lambda, SQS, DynamoDB, RDS and networking.',
    tags: ['IAM', 'S3', 'Lambda', 'SQS', 'DynamoDB', 'RDS'],
    technology: 'AWS',
  },
  {
    slug: 'system-design',
    name: 'System design',
    covers: 'Scaling, estimates, queues, retries and availability.',
    tags: ['Load balancing', 'Caching', 'URL shortener', 'News feed'],
    technology: 'System Design',
    tryIt: { label: 'Build a system, in the lab', href: '/lab' },
  },
  {
    slug: 'distributed-systems',
    name: 'Distributed systems',
    covers: 'CAP, quorums, clocks, locks and consensus.',
    tags: ['Replication', 'Distributed locking', 'Idempotency'],
    technology: 'Distributed Systems',
    tryIt: {
      label: 'Consistent hashing, in the playground',
      href: '/playground#consistent-hashing',
    },
  },
] as const satisfies readonly PracticeTopic[];

export type TopicSlug = (typeof TOPICS)[number]['slug'];

export const getTopic = (slug: string): PracticeTopic | undefined =>
  TOPICS.find((topic) => topic.slug === slug);

export const topicHref = (slug: string) => `/practice/${slug}`;

/** The timed test over every topic. Its scores are kept under this name. */
export const MIXED = 'mixed';
