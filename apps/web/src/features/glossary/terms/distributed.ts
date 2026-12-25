import type { Term } from '../term';

export const DISTRIBUTED: readonly Term[] = [
  {
    slug: 'consistency',
    name: 'Consistency',
    aka: 'strong consistency, linearizability',
    definition:
      'What a read may return after a write. Under strong consistency, once a write finishes, every later read sees it, whichever machine answers.',
    example:
      'Two people try to book seat 12A. With strong consistency, the second sees that it’s taken. This isn’t the C in ACID, which is about a database’s own rules.',
    related: ['eventual-consistency', 'cap-theorem', 'quorum'],
  },
  {
    slug: 'eventual-consistency',
    name: 'Eventual consistency',
    definition:
      'Copies may disagree for a while, but end up the same once writes stop. It buys speed and availability.',
    example:
      'A post’s like count says 1,204 in one region and 1,207 in another for a second. That’s fine for likes, and not for a bank balance.',
    related: ['consistency', 'replication-lag', 'cap-theorem'],
  },
  {
    slug: 'cap-theorem',
    name: 'CAP theorem',
    aka: 'consistency, availability, partition tolerance',
    definition:
      'When the network splits machines into groups that can’t talk, a system has to choose: refuse some requests, or answer with data that may be out of date.',
    example:
      'During a split, etcd stops taking writes on the smaller side, while Cassandra can be set to keep accepting them and sort out conflicts later.',
    related: ['consistency', 'eventual-consistency', 'quorum'],
    link: { label: 'Distributed systems quiz', href: '/practice/distributed-systems' },
  },
  {
    slug: 'quorum',
    name: 'Quorum',
    aka: 'majority, R + W > N',
    definition: 'The number of machines that have to agree before something counts as done.',
    example:
      'With 3 copies, writing to 2 and reading from 2 means every read overlaps the latest write. A majority of 5 is 3, so 2 can fail.',
    related: ['consensus', 'split-brain', 'consistency'],
  },
  {
    slug: 'consensus',
    name: 'Consensus',
    aka: 'Raft, Paxos',
    definition:
      'How several machines agree on one value or one order of events, even when some of them fail.',
    example:
      'Kubernetes keeps its state in etcd, which uses Raft. A change counts once a majority of the etcd machines have stored it.',
    related: ['quorum', 'leader-election', 'split-brain'],
  },
  {
    slug: 'leader-election',
    name: 'Leader election',
    definition:
      'Choosing one machine to do a job that only one should do, and choosing again if it fails.',
    example:
      'Three schedulers run, but only the one holding a 15-second lease sends the nightly emails. If it stops renewing the lease, another takes over.',
    related: ['consensus', 'distributed-lock', 'split-brain'],
  },
  {
    slug: 'split-brain',
    name: 'Split brain',
    definition:
      'Two machines both believing they’re the leader, usually after the network between them fails. Both accept writes, and the data drifts apart.',
    example:
      'The replica can’t reach the primary, so it promotes itself, but the primary is still serving users. Needing a majority to become leader prevents it.',
    related: ['quorum', 'leader-election', 'failover'],
  },
  {
    slug: 'idempotency',
    name: 'Idempotency',
    aka: 'idempotent, idempotency key',
    definition: 'Doing something twice has the same effect as doing it once.',
    example:
      '“Set the status to paid” is idempotent, and “charge ₹500” isn’t. Sending a unique key with the charge lets the server spot a repeat and return the first result.',
    related: ['retry', 'at-least-once-delivery', 'transaction'],
    article: 'idempotency-keys-for-safe-retries',
  },
  {
    slug: 'consistent-hashing',
    name: 'Consistent hashing',
    aka: 'hash ring, virtual nodes',
    definition:
      'A way to map keys to machines so that adding or removing one moves only a small share of the keys.',
    example:
      'With `hash(key) % 4`, a fifth cache server moves about 80% of the keys. With consistent hashing, it’s about 20%.',
    related: ['sharding', 'hot-key', 'load-balancing'],
    link: { label: 'Run it in the playground', href: '/playground#consistent-hashing' },
  },
  {
    slug: 'distributed-lock',
    name: 'Distributed lock',
    aka: 'lease, fencing token',
    definition:
      'A lock held across machines rather than threads. It has to expire in case its holder crashes, so a slow holder can lose it without noticing.',
    example:
      'A worker takes a 30-second lock, pauses for 40, then writes as if it still held it. A fencing token, which goes up with every lock, lets storage refuse that late write.',
    related: ['mutex', 'leader-election', 'idempotency'],
  },
  {
    slug: 'saga',
    name: 'Saga',
    aka: 'compensating transaction',
    definition:
      'A long operation split into steps in different services, each with an action that undoes it if a later step fails.',
    example:
      'Booking a trip reserves a flight, then a hotel. If the hotel is full, the saga cancels the flight.',
    related: ['transaction', 'transactional-outbox', 'eventual-consistency'],
  },
  {
    slug: 'transactional-outbox',
    name: 'Transactional outbox',
    aka: 'outbox pattern, dual write',
    definition:
      'Saving a message in the same database transaction as the change it’s about, then sending it from there, so neither can happen without the other.',
    example:
      'Placing an order adds a row to `orders` and one to `outbox`. A worker publishes the outbox to Kafka, so a crash can’t leave an order that nobody hears about.',
    related: ['saga', 'at-least-once-delivery', 'transaction'],
  },
  {
    slug: 'clock-skew',
    name: 'Clock skew',
    aka: 'logical clock, Lamport clock',
    definition:
      'The difference between the clocks of two machines. It’s never quite zero, so timestamps from different machines can’t prove which event came first.',
    example:
      'Server B’s clock is 200 ms behind. Its newer edit gets an older timestamp, so “last write wins” throws it away.',
    related: ['consistency', 'distributed-lock'],
  },
];
