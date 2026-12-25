import type { StepId } from './steps';

export interface Milestone {
  title: string;
  steps: readonly StepId[];
}

export interface Prerequisite {
  text: string;
  /** Another roadmap that covers it. */
  roadmap?: string;
}

export interface Roadmap {
  slug: string;
  name: string;
  audience: string;
  /** For the page and search engines. */
  description: string;
  prerequisites: readonly Prerequisite[];
  milestones: readonly Milestone[];
}

export const ROADMAPS: readonly Roadmap[] = [
  {
    slug: 'backend-engineer',
    name: 'Backend Engineer',
    audience: 'For developers who can write code and want to build services that hold up.',
    description:
      'From a first API to a service you can run in production: endpoints, data, reliability, and enough algorithms to get through an interview.',
    prerequisites: [
      { text: 'One programming language you’re comfortable in' },
      { text: 'Basic SQL: select, join and insert' },
      { text: 'Git and the command line' },
    ],
    milestones: [
      {
        title: 'Build an API',
        steps: ['rest-api-design', 'authentication', 'error-handling', 'api-versioning'],
      },
      {
        title: 'Store data well',
        steps: ['database-indexing', 'transactions', 'connection-pooling', 'caching'],
      },
      {
        title: 'Make it dependable',
        steps: ['testing-strategy', 'idempotency', 'background-jobs', 'security-fundamentals'],
      },
      {
        title: 'Run it',
        steps: ['logs', 'metrics', 'load-balancing', 'lab-first-launch'],
      },
      {
        title: 'Get the job',
        steps: ['hash-maps', 'two-pointers', 'sliding-window', 'questions-junior'],
      },
    ],
  },
  {
    slug: 'senior-backend-engineer',
    name: 'Senior Backend Engineer',
    audience: 'For engineers moving from writing features to owning services.',
    description:
      'What changes when the service is yours: code others can extend, data that outgrows one machine, and staying calm when production breaks.',
    prerequisites: [
      { text: 'Everything on the Backend Engineer roadmap', roadmap: 'backend-engineer' },
      { text: 'A service of yours that real people use' },
    ],
    milestones: [
      {
        title: 'Design code that lasts',
        steps: ['solid', 'design-patterns', 'performance-profiling'],
      },
      {
        title: 'Outgrow one database',
        steps: ['replication', 'database-sharding', 'distributed-locking', 'lab-url-shortener'],
      },
      {
        title: 'Work asynchronously',
        steps: ['message-queues', 'kafka', 'event-driven', 'lab-flash-sale'],
      },
      {
        title: 'Own production',
        steps: ['tracing', 'slos', 'alerting', 'incident-management'],
      },
      {
        title: 'Lead a design',
        steps: ['microservices', 'design-rate-limiter', 'design-payments', 'questions-senior'],
      },
    ],
  },
  {
    slug: 'system-design',
    name: 'System Design',
    audience: 'For engineers preparing for design interviews, or for designing the real thing.',
    description:
      'Building blocks first, then whole systems, with a lab to test your designs before an interviewer does.',
    prerequisites: [
      { text: 'You’ve built and deployed at least one service' },
      { text: 'You know what an index, a cache and a queue are for', roadmap: 'backend-engineer' },
    ],
    milestones: [
      {
        title: 'Building blocks',
        steps: ['load-balancing', 'caching', 'message-queues', 'lab-first-launch'],
      },
      {
        title: 'Data at scale',
        steps: ['replication', 'database-sharding', 'redis', 'lab-url-shortener'],
      },
      {
        title: 'Numbers and limits',
        steps: ['capacity-estimation', 'rate-limiting', 'slos', 'lab-flash-sale'],
      },
      {
        title: 'Classic designs',
        steps: [
          'design-url-shortener',
          'design-rate-limiter',
          'design-news-feed',
          'design-chat',
          'design-notifications',
        ],
      },
      {
        title: 'Harder designs',
        steps: [
          'design-autocomplete',
          'design-video',
          'design-payments',
          'lab-news-feed',
          'questions-design',
        ],
      },
    ],
  },
  {
    slug: 'cloud-engineer',
    name: 'Cloud Engineer',
    audience: 'For engineers taking responsibility for what runs on AWS.',
    description:
      'The AWS services that carry most systems, in the order you’ll need them, and how to run them without surprises.',
    prerequisites: [
      { text: 'You can build and run a small service' },
      { text: 'An AWS account, with a billing alert set' },
    ],
    milestones: [
      { title: 'Foundations', steps: ['networking', 'iam', 'ec2', 's3'] },
      { title: 'Run code', steps: ['lambda', 'ecs', 'aws-api-gateway', 'load-balancing'] },
      { title: 'Data and messages', steps: ['rds', 'dynamodb', 'sqs', 'sns'] },
      {
        title: 'Operate it',
        steps: ['cloudwatch', 'terraform', 'secrets-management', 'incident-management'],
      },
    ],
  },
  {
    slug: 'devops-engineer',
    name: 'DevOps Engineer',
    audience: 'For engineers who make it safe for everyone else to ship.',
    description:
      'Containers, pipelines, infrastructure as code and monitoring: everything between a commit and a system that stays up.',
    prerequisites: [
      { text: 'You can read code and write scripts' },
      { text: 'You’ve deployed something, even by hand' },
    ],
    milestones: [
      { title: 'Foundations', steps: ['linux', 'networking', 'docker'] },
      { title: 'Ship safely', steps: ['testing-strategy', 'ci-cd', 'deployment-strategies'] },
      {
        title: 'Infrastructure as code',
        steps: ['terraform', 'iam', 'secrets-management', 'kubernetes'],
      },
      {
        title: 'See what’s happening',
        steps: ['logs', 'metrics', 'opentelemetry', 'prometheus', 'grafana'],
      },
      {
        title: 'Keep it up',
        steps: ['slos', 'alerting', 'incident-management', 'lab-first-launch'],
      },
    ],
  },
  {
    slug: 'dsa-interview',
    name: 'DSA Interview',
    audience: 'For anyone with a coding round coming up.',
    description:
      'The patterns behind most coding questions, in an order where each one builds on the last.',
    prerequisites: [
      { text: 'Loops, functions and arrays in any language' },
      { text: 'A rough idea of what O(n) means' },
    ],
    milestones: [
      { title: 'The basics', steps: ['arrays', 'strings', 'hash-maps', 'linked-lists'] },
      {
        title: 'Patterns',
        steps: ['two-pointers', 'sliding-window', 'stacks', 'sorting', 'searching'],
      },
      { title: 'Trees and graphs', steps: ['trees', 'bst', 'heaps', 'graphs'] },
      {
        title: 'Recursion and beyond',
        steps: ['recursion', 'backtracking', 'dynamic-programming'],
      },
      { title: 'The interview', steps: ['timed-practice', 'questions-junior'] },
    ],
  },
];

export const getRoadmap = (slug: string) => ROADMAPS.find((roadmap) => roadmap.slug === slug);

export const roadmapHref = (slug: string): `/learn/${string}` => `/learn/${slug}`;

export const milestoneId = (index: number) => `milestone-${index + 1}`;

export const roadmapSteps = ({ milestones }: Roadmap): StepId[] =>
  milestones.flatMap(({ steps }) => [...steps]);
