import type { Term } from '../term';

export const MESSAGING: readonly Term[] = [
  {
    slug: 'message-queue',
    name: 'Message queue',
    aka: 'message broker, SQS, RabbitMQ',
    definition:
      'A place to leave work for another program to pick up later, so the sender doesn’t have to wait and spikes are smoothed out.',
    example:
      'Sign-up saves the user and queues a welcome email. If the email provider is down for ten minutes, sign-ups carry on and the emails go out late.',
    related: ['dead-letter-queue', 'at-least-once-delivery', 'publish-subscribe'],
    article: 'sqs-dead-letter-queues',
    link: { label: 'Survive a flash sale in the lab', href: '/lab#flash-sale' },
  },
  {
    slug: 'publish-subscribe',
    name: 'Publish–subscribe',
    aka: 'pub/sub, topic, SNS',
    definition:
      'Sending a message to a topic, where every subscriber gets its own copy. In a plain queue, each message goes to one worker.',
    example:
      '“Order placed” goes to billing, stock and email. Adding analytics later needs no change to the order service.',
    related: ['message-queue', 'consumer-lag', 'webhook'],
  },
  {
    slug: 'at-least-once-delivery',
    name: 'At-least-once delivery',
    aka: 'exactly once, at most once, duplicates',
    definition:
      'A promise that a message won’t be lost, at the price of sometimes arriving twice. Most queues work this way.',
    example:
      'A worker charges a card and crashes before confirming the message, so another worker gets it again. The handler has to notice that it’s been done.',
    related: ['idempotency', 'message-queue', 'transactional-outbox'],
    article: 'sqs-dead-letter-queues',
  },
  {
    slug: 'dead-letter-queue',
    name: 'Dead-letter queue',
    aka: 'DLQ, poison message',
    definition:
      'Where messages go after failing several times, so one bad message doesn’t block or repeat forever.',
    example:
      'An order with a missing address fails five times and moves to the dead-letter queue. An alarm fires, somebody fixes it and sends it round again.',
    related: ['message-queue', 'retry'],
    article: 'sqs-dead-letter-queues',
  },
  {
    slug: 'consumer-lag',
    name: 'Consumer lag',
    definition:
      'How many messages are waiting that a consumer hasn’t processed. A steady number is fine; a growing one means it can’t keep up.',
    example:
      'Kafka gets 5,000 messages a second and consumers handle 4,000, so lag grows by 3.6 million an hour. More consumers help only up to the number of partitions.',
    related: ['partitioning', 'backpressure', 'throughput'],
    link: { label: 'Kafka quiz', href: '/practice/kafka' },
  },
  {
    slug: 'webhook',
    name: 'Webhook',
    definition:
      'An HTTP request that another service sends you when something happens, so you don’t have to keep asking.',
    example:
      'A payment provider posts “payment succeeded” to your URL. Check its signature, answer quickly, and expect the same event more than once.',
    related: ['idempotency', 'publish-subscribe', 'retry'],
  },
  {
    slug: 'api-gateway',
    name: 'API gateway',
    definition:
      'The single entrance to a set of services. It handles what they all need, such as sign-in, rate limits and routing.',
    example:
      '`/orders` and `/users` reach different services through one address, and neither has to check tokens or count requests itself.',
    related: ['throttling', 'load-balancing', 'single-point-of-failure'],
  },
  {
    slug: 'cursor-pagination',
    name: 'Cursor pagination',
    aka: 'keyset pagination, offset, infinite scroll',
    definition:
      'Fetching the next page by asking for what comes after the last item, rather than by skipping a number of rows.',
    example:
      '`OFFSET 100000` reads and throws away 100,000 rows. `WHERE id < 5321 ORDER BY id DESC LIMIT 20` goes straight there, and new items don’t cause repeats.',
    related: ['index', 'latency'],
  },
];
