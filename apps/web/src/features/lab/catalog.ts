/**
 * The components a design can use, and how each one behaves under load. Capacities are round
 * numbers chosen to teach the shape of a system, not benchmarks: real ones depend on the work.
 */

export const COMPONENT_KINDS = [
  'client',
  'cdn',
  'load-balancer',
  'gateway',
  'service',
  'cache',
  'database',
  'search',
  'kafka',
  'rabbitmq',
  'worker',
  'storage',
] as const;

export type ComponentKind = (typeof COMPONENT_KINDS)[number];

export type RequestClass = 'static' | 'read' | 'write';
export const REQUEST_CLASSES: readonly RequestClass[] = ['static', 'read', 'write'];

export interface ComponentInfo {
  name: string;
  summary: string;
  whenItFails: string;
  scaling: string;
  /** What one instance handles each second. Null for managed services that scale by themselves. */
  capacity: Record<RequestClass, number> | null;
  /** The capacity in words, for the reference table. */
  capacityLabel: string;
  /** Time one request takes when the component is idle. */
  latencyMs: number;
  /** What it can call. */
  targets: readonly ComponentKind[];
}

const every = (rate: number): Record<RequestClass, number> => ({
  static: rate,
  read: rate,
  write: rate,
});

export const COMPONENTS: Record<ComponentKind, ComponentInfo> = {
  client: {
    name: 'Client',
    summary: 'Every browser and app using your system. All traffic starts here.',
    whenItFails: 'Not something you run, so it can’t be taken down here.',
    scaling: 'You don’t scale it. You prepare for it.',
    capacity: null,
    capacityLabel: 'Sends the traffic',
    latencyMs: 0,
    targets: ['cdn', 'load-balancer', 'gateway', 'service', 'storage'],
  },
  cdn: {
    name: 'CDN',
    summary: 'Serves files from a location near the user. Here, 95% of files are already cached.',
    whenItFails: 'Files stop loading, and anything routed through it stops too.',
    scaling: 'The provider scales it for you.',
    capacity: null,
    capacityLabel: 'Managed',
    latencyMs: 10,
    targets: ['load-balancer', 'gateway', 'service', 'storage'],
  },
  'load-balancer': {
    name: 'Load balancer',
    summary: 'Spreads requests over healthy instances and skips the ones that are down.',
    whenItFails: 'Everything behind it is unreachable, so run at least two.',
    scaling: 'Add instances. It’s rarely the first thing to run out.',
    capacity: every(50_000),
    capacityLabel: '50,000 requests/s',
    latencyMs: 1,
    targets: ['gateway', 'service'],
  },
  gateway: {
    name: 'API gateway',
    summary: 'One front door for your APIs: authentication, rate limits, and routing by path.',
    whenItFails: 'Every API behind it is unreachable, so run at least two.',
    scaling: 'Add instances. It keeps no state of its own.',
    capacity: every(10_000),
    capacityLabel: '10,000 requests/s',
    latencyMs: 4,
    targets: ['load-balancer', 'service'],
  },
  service: {
    name: 'App server',
    summary: 'Your business logic. It keeps no state, so any instance can answer any request.',
    whenItFails: 'A load balancer sends its traffic to the instances that are left.',
    scaling: 'Add instances, with a load balancer or gateway in front to share the traffic.',
    capacity: every(1_000),
    capacityLabel: '1,000 requests/s',
    latencyMs: 15,
    targets: [
      'service',
      'load-balancer',
      'cache',
      'database',
      'search',
      'kafka',
      'rabbitmq',
      'storage',
    ],
  },
  cache: {
    name: 'Redis cache',
    summary: 'Keeps popular data in memory, so most reads never reach the database.',
    whenItFails: 'Every read falls through to the database at once.',
    scaling: 'Raise the hit rate first. Add nodes so losing one isn’t losing the cache.',
    capacity: every(100_000),
    capacityLabel: '100,000 operations/s',
    latencyMs: 1,
    targets: [],
  },
  database: {
    name: 'Database',
    summary: 'The source of truth. The primary takes writes, and replicas share the reads.',
    whenItFails: 'A replica takes over. With no replica, reads and writes both stop.',
    scaling: 'Replicas add read capacity. Only shards add write capacity.',
    capacity: { static: 5_000, read: 5_000, write: 1_000 },
    capacityLabel: '5,000 reads/s or 1,000 writes/s',
    latencyMs: 5,
    targets: [],
  },
  search: {
    name: 'Search engine',
    summary: 'Answers text searches. Once connected, it takes a fifth of reads off the database.',
    whenItFails: 'Search stops working while the rest of the product carries on.',
    scaling: 'Add nodes, and keep it filled by a worker rather than by the request.',
    capacity: every(1_000),
    capacityLabel: '1,000 queries/s',
    latencyMs: 30,
    targets: [],
  },
  kafka: {
    name: 'Kafka',
    summary: 'A durable log of events. Every connected worker group reads every event.',
    whenItFails: 'Requests that publish to it fail, unless the events are stored first.',
    scaling: 'Add brokers and partitions.',
    capacity: every(50_000),
    capacityLabel: '50,000 events/s',
    latencyMs: 5,
    targets: ['worker'],
  },
  rabbitmq: {
    name: 'RabbitMQ',
    summary: 'A job queue. Each job goes to one of the connected worker groups.',
    whenItFails: 'Requests that publish to it fail, unless the jobs are stored first.',
    scaling: 'Add nodes. It’s built for routing jobs, not for keeping a long history.',
    capacity: every(10_000),
    capacityLabel: '10,000 jobs/s',
    latencyMs: 3,
    targets: ['worker'],
  },
  worker: {
    name: 'Worker',
    summary: 'Does slow work outside the request, taking jobs from a queue at its own pace.',
    whenItFails: 'Jobs wait in the queue and are picked up later. Users don’t see an error.',
    scaling: 'Add instances until the backlog stops growing.',
    capacity: every(100),
    capacityLabel: '100 jobs/s',
    latencyMs: 50,
    targets: ['cache', 'database', 'search', 'storage', 'service', 'kafka', 'rabbitmq'],
  },
  storage: {
    name: 'Object storage',
    summary: 'Keeps files such as images and videos, cheaply and durably.',
    whenItFails: 'Files that the CDN hasn’t cached stop loading.',
    scaling: 'The provider scales it for you. Put a CDN in front for speed.',
    capacity: null,
    capacityLabel: 'Managed',
    latencyMs: 40,
    targets: [],
  },
};

/** Components a reader can add. A design has exactly one client, which is always there. */
export const ADDABLE_KINDS = COMPONENT_KINDS.filter((kind) => kind !== 'client');

/** Managed components have no instances to add or lose. */
export function isManaged(kind: ComponentKind): boolean {
  return COMPONENTS[kind].capacity === null;
}

export function isQueue(kind: ComponentKind): boolean {
  return kind === 'kafka' || kind === 'rabbitmq';
}
