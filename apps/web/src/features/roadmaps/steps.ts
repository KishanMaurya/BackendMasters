import type { CategorySlug, DsaTopic, ExperienceLevel } from '@backendmasters/shared';
import { labKey, stepKey } from '../learning/library';
import type { TopicSlug } from '../practice/topics';

/**
 * Everything a roadmap can ask for. Roadmaps share these, so a step finished on one is finished
 * on all of them. Each says what you can do afterwards, which holds whether or not a lesson for
 * it has been published here yet.
 */

/** Where a step can be learned or practised. Links appear once there's something published. */
export type Source =
  /** The track says where the topic is defined. Articles count whichever track they're in. */
  | { type: 'articles'; track: CategorySlug; topic: string }
  | { type: 'problems'; topic: DsaTopic }
  | { type: 'questions'; level?: ExperienceLevel; technology?: string }
  | { type: 'lab'; challenge: string }
  | { type: 'exercise'; id: string }
  | { type: 'quiz'; topic: TopicSlug };

export interface Step {
  title: string;
  /** What you can do afterwards, starting with a verb. */
  outcome: string;
  sources: readonly Source[];
}

const from =
  (track: CategorySlug) =>
  (topic: string, outcome: string, title = topic) => ({
    title,
    outcome,
    sources: [{ type: 'articles', track, topic }] as const,
  });

const backend = from('backend-engineering');
const hld = from('hld');
const lld = from('lld');
const design = from('system-design');
const aws = from('aws');
const observability = from('observability');

const dsa = (topic: DsaTopic, name: string, outcome: string): Step => ({
  title: name,
  outcome,
  sources: [
    { type: 'problems', topic },
    { type: 'articles', track: 'dsa', topic: name },
  ],
});

const lab = (challenge: string, title: string, outcome: string): Step => ({
  title,
  outcome,
  sources: [{ type: 'lab', challenge }],
});

/** Subjects with no track here yet. */
const unwritten = (title: string, outcome: string): Step => ({ title, outcome, sources: [] });

export const STEPS = {
  // Building services
  'rest-api-design': backend(
    'REST API design',
    'Design endpoints another team can use without asking you questions.',
  ),
  authentication: backend(
    'Authentication and authorization',
    'Build sign-in and permissions, and explain why they’re separate problems.',
  ),
  'error-handling': backend(
    'Error handling',
    'Return errors a caller can act on, without leaking what’s inside.',
  ),
  'api-versioning': backend(
    'API versioning',
    'Change an API without breaking the clients already using it.',
  ),
  'database-indexing': backend(
    'Database indexing',
    'Read a query plan, then add the index that fixes a slow query.',
  ),
  transactions: backend(
    'Transactions and isolation',
    'Pick an isolation level, and name what can still go wrong at it.',
  ),
  'connection-pooling': backend(
    'Connection pooling',
    'Size a pool, and explain why a bigger one can be slower.',
  ),
  'background-jobs': backend(
    'Background jobs',
    'Move slow work out of a request, and make it safe to run twice.',
  ),
  idempotency: backend('Idempotency', 'Let a client retry a payment without charging twice.'),
  'testing-strategy': backend(
    'Testing strategy',
    'Decide what to test at which level, and keep the suite quick enough to run.',
  ),
  'security-fundamentals': backend(
    'Security fundamentals',
    'Spot injection, broken access control and leaked secrets in a code review.',
  ),
  'performance-profiling': backend(
    'Performance profiling',
    'Find where the time goes before you change anything.',
  ),

  // Designing code
  solid: lld('SOLID principles', 'Say which principle a messy class breaks, and split it.'),
  'design-patterns': lld(
    'Design patterns',
    'Recognise the few patterns that earn their place, and when to skip them.',
  ),

  // Building blocks
  'load-balancing': hld(
    'Load balancing',
    'Choose how to spread traffic, and what happens when a server dies.',
  ),
  caching: hld('Caching', 'Decide what to cache, for how long, and how it goes wrong.'),
  redis: hld('Redis', 'Use Redis for more than a cache, and know what a restart loses.'),
  replication: hld('Replication', 'Add read replicas, and deal with the ones that lag behind.'),
  'database-sharding': hld(
    'Database sharding',
    'Pick a shard key, and say which queries it makes harder.',
  ),
  'message-queues': hld(
    'Message queues',
    'Put a queue between services, and handle a job that keeps failing.',
  ),
  kafka: hld('Kafka', 'Choose partitions and consumer groups that keep the order you need.'),
  'event-driven': hld(
    'Event-driven architecture',
    'Publish events without losing any when a process crashes halfway.',
  ),
  'rate-limiting': hld('Rate limiting', 'Protect a service from one greedy client, fairly.'),
  'distributed-locking': hld(
    'Distributed locking',
    'Stop two workers doing the same job, and know when a lock isn’t enough.',
  ),
  microservices: hld(
    'Microservices',
    'Say what splitting a service costs, and when it’s worth paying.',
  ),
  'capacity-estimation': unwritten(
    'Capacity estimation',
    'Turn “ten million users” into requests a second, storage and servers in five minutes.',
  ),

  // Whole systems
  'design-url-shortener': design(
    'URL shortener',
    'Design a read-heavy system from requirements to bottlenecks.',
  ),
  'design-rate-limiter': design(
    'Rate limiter',
    'Compare limiting algorithms, and share counts between servers.',
  ),
  'design-news-feed': design(
    'News feed',
    'Choose between building feeds on write and on read, and defend it.',
  ),
  'design-chat': design('Chat system', 'Deliver messages in order to people who drop in and out.'),
  'design-notifications': design(
    'Notification service',
    'Send millions of messages without sending any of them twice.',
  ),
  'design-autocomplete': design(
    'Search autocomplete',
    'Answer on every keystroke, from data that keeps changing.',
  ),
  'design-video': design(
    'Video streaming',
    'Get a large file from an upload to every kind of screen.',
  ),
  'design-payments': design(
    'Payment processing',
    'Move money when any call can fail halfway through.',
  ),

  // Running it
  logs: observability('Logs', 'Write logs you can search during an incident.'),
  metrics: observability(
    'Metrics',
    'Pick the handful of numbers that say whether users are happy.',
  ),
  tracing: observability(
    'Distributed tracing',
    'Follow one slow request through every service it touched.',
  ),
  opentelemetry: observability(
    'OpenTelemetry',
    'Instrument a service once, and send the data anywhere.',
  ),
  prometheus: observability(
    'Prometheus',
    'Collect metrics, and query them for rates and percentiles.',
  ),
  grafana: observability(
    'Grafana',
    'Build a dashboard that answers a question at three in the morning.',
  ),
  slos: observability(
    'SLI, SLO, SLA',
    'Set a target users would agree with, and spend its error budget.',
    'SLIs, SLOs and SLAs',
  ),
  alerting: observability('Alerting', 'Page someone only when users are hurting and they can act.'),
  'incident-management': observability(
    'Incident management',
    'Run an incident, then a review that finds causes instead of culprits.',
  ),

  // AWS
  iam: aws('IAM', 'Give a service exactly the permissions it needs, and no more.'),
  ec2: aws('EC2', 'Run a virtual machine, and know when you shouldn’t have to.'),
  s3: aws('S3', 'Store files safely, and keep them private by default.'),
  lambda: aws('Lambda', 'Run code without servers, and work within its limits.'),
  ecs: aws('ECS', 'Run containers in production without managing a cluster by hand.'),
  'aws-api-gateway': aws(
    'API Gateway',
    'Put a managed front door before your functions and services.',
  ),
  rds: aws('RDS', 'Run a managed database with backups and failover you’ve tested.'),
  dynamodb: aws('DynamoDB', 'Model a table around the questions you’ll ask of it.'),
  sqs: aws('SQS', 'Queue work, and catch the messages that keep failing.'),
  sns: aws('SNS', 'Send one event to many subscribers.'),
  cloudwatch: aws(
    'CloudWatch',
    'Find out what a cloud service is doing, and get told when it stops.',
  ),
  terraform: aws(
    'Terraform',
    'Describe infrastructure as code, and review a change before it happens.',
  ),

  // Platform work
  linux: unwritten('Linux basics', 'Find what’s using a server’s CPU, memory, disk and ports.'),
  networking: unwritten(
    'Networking basics',
    'Trace a request through DNS, TCP and TLS, and say where it failed.',
  ),
  docker: unwritten('Docker', 'Build a small image that runs the same everywhere.'),
  kubernetes: unwritten('Kubernetes', 'Deploy a service, and work out why its pod won’t start.'),
  'ci-cd': unwritten(
    'CI/CD',
    'Take a change from commit to production without doing any of it by hand.',
  ),
  'deployment-strategies': unwritten(
    'Deployment strategies',
    'Release to a few users first, and roll back in a minute.',
  ),
  'secrets-management': unwritten(
    'Secrets management',
    'Keep keys out of code, and replace one without downtime.',
  ),

  // Algorithms
  arrays: dsa('arrays', 'Arrays', 'Replace a nested loop with one pass.'),
  strings: dsa('strings', 'Strings', 'Compare, reverse and search text without needless copies.'),
  'hash-maps': dsa(
    'hash-maps',
    'Hash Maps',
    'Trade memory for speed, and know when you’re doing it.',
  ),
  'linked-lists': dsa(
    'linked-lists',
    'Linked Lists',
    'Reverse a list, and find a loop, without losing a node.',
  ),
  stacks: dsa('stacks', 'Stacks', 'Match pairs, and find the next greater value.'),
  'two-pointers': dsa(
    'two-pointers',
    'Two Pointers',
    'Walk from both ends when the data is sorted.',
  ),
  'sliding-window': dsa(
    'sliding-window',
    'Sliding Window',
    'Find the best run of items without starting over each time.',
  ),
  searching: dsa('searching', 'Searching', 'Write a binary search that gets its edges right.'),
  sorting: dsa('sorting', 'Sorting', 'Say what a sort costs, and what it makes easy afterwards.'),
  trees: dsa('trees', 'Trees', 'Walk a tree by depth and by level.'),
  bst: dsa('binary-search-trees', 'Binary Search Trees', 'Use the ordering to skip half the tree.'),
  heaps: dsa('heaps', 'Heaps', 'Keep the top few of a stream too big to sort.'),
  graphs: dsa('graphs', 'Graphs', 'Model a problem as a graph, then find a path or a cycle.'),
  recursion: dsa('recursion', 'Recursion', 'Name the base case first, and trust the rest.'),
  backtracking: dsa('backtracking', 'Backtracking', 'Try every choice, and drop bad ones early.'),
  'dynamic-programming': dsa(
    'dynamic-programming',
    'Dynamic Programming',
    'Spot repeated work, and write down the recurrence.',
  ),
  'timed-practice': unwritten(
    'Practise out loud',
    'Solve two unseen problems in 45 minutes while explaining yourself.',
  ),

  // The lab
  'lab-first-launch': lab(
    'first-launch',
    'Lab: First launch',
    'Take one server to 2,400 requests a second, and survive losing any part of it.',
  ),
  'lab-url-shortener': lab(
    'url-shortener',
    'Lab: URL shortener',
    'Serve 20,000 reads a second without a wall of replicas.',
  ),
  'lab-flash-sale': lab(
    'flash-sale',
    'Lab: Flash sale',
    'Accept every order in a spike the database can’t keep up with.',
  ),
  'lab-news-feed': lab(
    'news-feed',
    'Lab: News feed',
    'Keep a busy feed quick as well as standing.',
  ),

  // Interviews
  'questions-junior': {
    title: 'Junior interview questions',
    outcome: 'Answer the common ones out loud, in your own words.',
    sources: [{ type: 'questions', level: 'junior' }],
  },
  'questions-senior': {
    title: 'Senior interview questions',
    outcome: 'Explain the trade-off behind each answer, not only the answer.',
    sources: [{ type: 'questions', level: 'senior' }],
  },
  'questions-design': {
    title: 'System design questions',
    outcome: 'Answer a follow-up “why?” three times in a row.',
    sources: [{ type: 'questions', technology: 'System Design' }],
  },
} as const satisfies Record<string, Step>;

export type StepId = keyof typeof STEPS;

/** Playground exercises that practise a step. */
const EXERCISES: Partial<Record<StepId, string>> = {
  caching: 'lru-cache',
  metrics: 'percentile',
  'rate-limiting': 'rate-limiter',
};

/** Quizzes that cover a step. */
const QUIZZES: Partial<Record<StepId, TopicSlug>> = {
  transactions: 'sql',
  'database-indexing': 'postgresql',
  'connection-pooling': 'postgresql',
  redis: 'redis',
  kafka: 'kafka',
  replication: 'distributed-systems',
  'distributed-locking': 'distributed-systems',
  'capacity-estimation': 'system-design',
  iam: 'aws',
  sqs: 'aws',
  dynamodb: 'aws',
  'questions-design': 'system-design',
};

export function getStep(id: StepId): Step {
  const step: Step = STEPS[id];
  const exercise = EXERCISES[id];
  const quiz = QUIZZES[id];
  return {
    ...step,
    sources: [
      ...step.sources,
      ...(exercise ? [{ type: 'exercise' as const, id: exercise }] : []),
      ...(quiz ? [{ type: 'quiz' as const, topic: quiz }] : []),
    ],
  };
}

/** Where a step's completion is kept. A lab step is ticked by solving its challenge. */
export function doneKey(id: StepId): string {
  const [source] = getStep(id).sources;
  return source?.type === 'lab' ? labKey(source.challenge) : stepKey(id);
}
