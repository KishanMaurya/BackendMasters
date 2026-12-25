import type { Term } from '../term';

export const RELIABILITY: readonly Term[] = [
  {
    slug: 'availability',
    name: 'Availability',
    aka: 'uptime, nines, high availability',
    definition: 'The share of time, or of requests, for which a system works.',
    example:
      '99.9% allows about 43 minutes of downtime in 30 days, and 99.99% about 4. Two services that both have to work at 99.9% give 99.8% together.',
    related: ['slo', 'failover', 'single-point-of-failure'],
  },
  {
    slug: 'single-point-of-failure',
    name: 'Single point of failure',
    aka: 'SPOF',
    definition: 'One part that takes the whole system down with it when it fails.',
    example:
      'Six API servers share one Redis for sessions. When that Redis restarts, everyone is signed out, however many servers are running.',
    related: ['failover', 'availability', 'graceful-degradation'],
  },
  {
    slug: 'failover',
    name: 'Failover',
    definition: 'Switching to a standby when the main copy fails.',
    example:
      'The primary database stops answering, and a replica is promoted in 40 seconds. Writes fail during the switch, so clients need to retry.',
    related: ['replication', 'leader-election', 'split-brain'],
  },
  {
    slug: 'timeout',
    name: 'Timeout',
    definition:
      'The longest you’ll wait for an answer before giving up. Without one, a slow dependency holds your threads and connections until none are left.',
    example:
      'The recommendations call normally takes 50 ms, so it gets a 300 ms timeout. If it’s exceeded, the page shows popular items instead.',
    related: ['retry', 'circuit-breaker', 'graceful-degradation'],
  },
  {
    slug: 'retry',
    name: 'Retry with backoff',
    aka: 'exponential backoff',
    definition:
      'Trying a failed request again, waiting longer each time so a struggling service gets room to recover.',
    example:
      'Wait 100 ms, then 200, then 400, then give up. Retry only what can be repeated safely, and only at one layer: three layers with three attempts each can turn one request into 27.',
    related: ['jitter', 'idempotency', 'circuit-breaker'],
    link: { label: 'Write one in the playground', href: '/playground#retry-with-jitter' },
  },
  {
    slug: 'jitter',
    name: 'Jitter',
    definition:
      'A random amount added to a delay, so that many clients don’t all act at the same moment.',
    example:
      'A thousand clients lose their connection together. Without jitter, all of them reconnect exactly one second later and knock the server over again.',
    related: ['retry', 'cache-stampede'],
    link: { label: 'Write one in the playground', href: '/playground#retry-with-jitter' },
  },
  {
    slug: 'circuit-breaker',
    name: 'Circuit breaker',
    definition:
      'A guard that stops calling a failing service for a while and fails at once instead. It then lets a few calls through to see whether the service is back.',
    example:
      'After half of the last 20 calls to the payment provider fail, the breaker opens for 30 seconds. Checkout says so straight away, rather than hanging for 10 seconds.',
    related: ['timeout', 'retry', 'bulkhead'],
    link: { label: 'Run one in the playground', href: '/playground#circuit-breaker' },
  },
  {
    slug: 'bulkhead',
    name: 'Bulkhead',
    definition:
      'Giving each dependency its own limited share of resources, so a problem with one can’t use up everything.',
    example:
      'At most 10 of 100 connections may be used for reports. When reports get slow, orders still have the other 90.',
    related: ['circuit-breaker', 'connection-pool'],
  },
  {
    slug: 'backpressure',
    name: 'Backpressure',
    definition:
      'A slow consumer telling the producer to slow down, instead of letting work pile up until memory runs out.',
    example:
      'In Node.js, `write()` returns `false` when a stream’s buffer is full. Stop reading the file until `drain` fires, and a 5 GB upload needs only a little memory.',
    related: ['throttling', 'load-shedding', 'message-queue'],
    link: { label: 'Node.js quiz', href: '/practice/nodejs' },
  },
  {
    slug: 'throttling',
    name: 'Throttling',
    aka: 'rate limiting, token bucket',
    definition: 'Limiting how often one client may do something in a period.',
    example:
      'Each API key gets 100 requests a minute. The next one gets status `429` with a `Retry-After` header saying when to try again.',
    related: ['backpressure', 'load-shedding', 'api-gateway'],
    article: 'rate-limiter-system-design',
    link: { label: 'Write one in the playground', href: '/playground#rate-limiter' },
  },
  {
    slug: 'load-shedding',
    name: 'Load shedding',
    definition:
      'Refusing some requests on purpose when overloaded, so the rest still finish in time.',
    example:
      'Above 90% CPU, a shop answers search suggestions with status `503` and keeps its capacity for checkout.',
    related: ['throttling', 'graceful-degradation', 'backpressure'],
  },
  {
    slug: 'graceful-degradation',
    name: 'Graceful degradation',
    aka: 'fallback',
    definition: 'Losing a feature rather than the whole page when something it depends on fails.',
    example:
      'Reviews don’t load, so the product page shows everything else, and people can still buy.',
    related: ['timeout', 'circuit-breaker', 'load-shedding'],
  },
];
