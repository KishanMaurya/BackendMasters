import type { Term } from '../term';

export const OPERATIONS: readonly Term[] = [
  {
    slug: 'slo',
    name: 'SLI, SLO and SLA',
    aka: 'service level objective, indicator, agreement',
    definition:
      'An SLI is a measurement, an SLO is your target for it, and an SLA is a promise to customers with a penalty if you miss it.',
    example:
      'SLI: the share of requests that succeed. SLO: 99.9% over 30 days. SLA: customers get money back below 99.5%.',
    related: ['error-budget', 'availability', 'percentile'],
    article: 'sli-slo-sla-explained',
  },
  {
    slug: 'error-budget',
    name: 'Error budget',
    aka: 'burn rate',
    definition:
      'How much failure an SLO allows. While some is left you can take risks, and once it’s spent you work on stability.',
    example:
      'An SLO of 99.9% over 10 million requests allows 10,000 failures. One bad release that fails 7,000 leaves 3,000 for the rest of the month.',
    related: ['slo', 'canary-release'],
    article: 'sli-slo-sla-explained',
  },
  {
    slug: 'observability',
    name: 'Observability',
    aka: 'logs, metrics, traces, monitoring',
    definition:
      'Being able to work out what’s happening inside a system from what it sends out: logs, metrics and traces.',
    example:
      'A metric shows that errors rose at 14:05, a trace shows that they come from the payment call, and a log line shows that a certificate expired.',
    related: ['distributed-tracing', 'slo'],
  },
  {
    slug: 'distributed-tracing',
    name: 'Distributed tracing',
    aka: 'span, trace ID, OpenTelemetry',
    definition:
      'Following one request through every service it touches, by passing an ID along with it.',
    example:
      'A slow checkout’s trace shows 12 spans, and one of them, an address lookup, took 1.8 of the 2 seconds.',
    related: ['observability', 'latency'],
  },
  {
    slug: 'health-check',
    name: 'Health check',
    aka: 'liveness, readiness, heartbeat',
    definition:
      'A small request that asks whether a server can do its job. Liveness decides whether to restart it, and readiness whether to send it traffic.',
    example:
      'A server that’s still loading its cache is live but not ready. Restarting it would only make it start again.',
    related: ['load-balancing', 'failover'],
    article: 'how-load-balancers-distribute-traffic',
  },
  {
    slug: 'canary-release',
    name: 'Canary release',
    aka: 'gradual rollout',
    definition: 'Giving a new version to a few users first, and going further only if it behaves.',
    example:
      'Version 2 gets 5% of traffic for 15 minutes. Its error rate is three times higher, so it’s rolled back, and 95% of users never saw it.',
    related: ['blue-green-deployment', 'error-budget'],
  },
  {
    slug: 'blue-green-deployment',
    name: 'Blue-green deployment',
    definition:
      'Running the old and new versions side by side and switching all traffic at once, so switching back is just as quick.',
    example:
      'Green runs the new version and passes its checks, then the load balancer moves over from blue. Both share a database, so its changes have to work with either version.',
    related: ['canary-release', 'load-balancing'],
  },
];
