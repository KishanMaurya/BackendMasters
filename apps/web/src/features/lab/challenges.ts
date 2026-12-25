import { createNode, type Design, type DesignEdge, type DesignNode } from './design';
import type { Goals } from './insights';
import type { Traffic } from './simulate';

export interface Challenge {
  id: string;
  name: string;
  brief: string;
  /** What to notice, for after the reader has tried. */
  lesson: string;
  traffic: Traffic;
  goals: Goals | null;
  start: Design;
  /** One design that meets every goal. There are others. */
  solution: Design | null;
}

const COLUMN = 250;
const ROW = 120;
const STACKED = { column: 200, row: 130 };
const at = (column: number, row: number) => ({ x: column * COLUMN, y: row * ROW });

function design(nodes: DesignNode[], links: readonly (readonly [string, string])[]): Design {
  const edges: DesignEdge[] = links.map(([source, target]) => ({ source, target }));
  return { nodes, edges };
}

export const CHALLENGES: readonly Challenge[] = [
  {
    id: 'first-launch',
    name: 'First launch',
    brief:
      'Your product runs on one server and one database, and you’re about to be featured in the news. Get it ready for 2,400 requests a second, half of them for images and scripts.',
    lesson:
      'Files never needed to reach your servers: a CDN takes half the traffic away. After that, a load balancer lets you run enough servers to lose one, and a replica does the same for the database.',
    traffic: { rps: 2_400, mix: { static: 0.5, read: 0.45, write: 0.05 } },
    goals: { maxInstances: 7 },
    start: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('service', 'service-1', at(1, 1)),
        createNode('database', 'database-1', at(2, 1)),
      ],
      [
        ['client-1', 'service-1'],
        ['service-1', 'database-1'],
      ],
    ),
    solution: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('cdn', 'cdn-1', at(1, 0)),
        createNode('storage', 'storage-1', at(2, 0)),
        createNode('load-balancer', 'load-balancer-1', at(1, 1), { instances: 2 }),
        createNode('service', 'service-1', at(2, 1), { instances: 3 }),
        createNode('database', 'database-1', at(3, 1), { instances: 2 }),
      ],
      [
        ['client-1', 'cdn-1'],
        ['cdn-1', 'storage-1'],
        ['client-1', 'load-balancer-1'],
        ['load-balancer-1', 'service-1'],
        ['service-1', 'database-1'],
      ],
    ),
  },
  {
    id: 'url-shortener',
    name: 'URL shortener',
    brief:
      'Almost every request looks up a short link, and only one in a hundred creates one. Serve 20,000 requests a second, quickly, without paying for a wall of database replicas.',
    lesson:
      'When reads outnumber writes 99 to 1, a cache does the work of several replicas. It needs a second node, though: lose the only one, and every read lands on the database at once.',
    traffic: { rps: 20_000, mix: { static: 0, read: 0.99, write: 0.01 } },
    goals: { maxInstances: 34, maxLatencyMs: 80 },
    start: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('load-balancer', 'load-balancer-1', at(1, 1), { instances: 2 }),
        createNode('service', 'service-1', at(2, 1), { instances: 8 }),
        createNode('database', 'database-1', at(3, 1)),
      ],
      [
        ['client-1', 'load-balancer-1'],
        ['load-balancer-1', 'service-1'],
        ['service-1', 'database-1'],
      ],
    ),
    solution: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('load-balancer', 'load-balancer-1', at(1, 1), { instances: 2 }),
        createNode('service', 'service-1', at(2, 1), { instances: 28 }),
        createNode('cache', 'cache-1', at(3, 0), { instances: 2, hitRate: 90 }),
        createNode('database', 'database-1', at(3, 2), { instances: 2 }),
      ],
      [
        ['client-1', 'load-balancer-1'],
        ['load-balancer-1', 'service-1'],
        ['service-1', 'cache-1'],
        ['service-1', 'database-1'],
      ],
    ),
  },
  {
    id: 'flash-sale',
    name: 'Flash sale',
    brief:
      'The sale opens and 3,200 orders arrive every second for ten minutes. Accept every one of them, on a budget too small to shard the database.',
    lesson:
      'A queue turns a spike into a backlog. Orders are accepted at once and saved at a pace the database can take. The cost is that an order isn’t in the database yet when the user sees “received”.',
    traffic: { rps: 4_000, mix: { static: 0, read: 0.2, write: 0.8 } },
    goals: { maxInstances: 14 },
    start: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('load-balancer', 'load-balancer-1', at(1, 1), { instances: 2 }),
        createNode('service', 'service-1', at(2, 1), { instances: 5 }),
        createNode('database', 'database-1', at(3, 1), { instances: 2 }),
      ],
      [
        ['client-1', 'load-balancer-1'],
        ['load-balancer-1', 'service-1'],
        ['service-1', 'database-1'],
      ],
    ),
    solution: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('load-balancer', 'load-balancer-1', at(1, 1), { instances: 2 }),
        createNode('service', 'service-1', at(2, 1), { instances: 5, queueWrites: true }),
        createNode('rabbitmq', 'rabbitmq-1', at(3, 0), { instances: 2 }),
        createNode('worker', 'worker-1', at(4, 0), { instances: 3 }),
        createNode('database', 'database-1', at(4, 1), { instances: 2 }),
      ],
      [
        ['client-1', 'load-balancer-1'],
        ['load-balancer-1', 'service-1'],
        ['service-1', 'rabbitmq-1'],
        ['rabbitmq-1', 'worker-1'],
        ['worker-1', 'database-1'],
        ['service-1', 'database-1'],
      ],
    ),
  },
  {
    id: 'news-feed',
    name: 'News feed',
    brief:
      'A social feed at 30,000 requests a second: mostly photos, then people scrolling, then a few posting. Keep it quick as well as standing, with an average of 40 ms or less.',
    lesson:
      'Speed and capacity are the same problem here. The busier a component is, the longer requests wait in it, so headroom is what keeps the feed quick.',
    traffic: { rps: 30_000, mix: { static: 0.6, read: 0.38, write: 0.02 } },
    goals: { maxInstances: 32, maxLatencyMs: 40 },
    start: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('load-balancer', 'load-balancer-1', at(1, 1), { instances: 2 }),
        createNode('service', 'service-1', at(2, 1), { instances: 12 }),
        createNode('storage', 'storage-1', at(3, 0)),
        createNode('database', 'database-1', at(3, 1), { instances: 2 }),
      ],
      [
        ['client-1', 'load-balancer-1'],
        ['load-balancer-1', 'service-1'],
        ['service-1', 'storage-1'],
        ['service-1', 'database-1'],
      ],
    ),
    solution: design(
      [
        createNode('client', 'client-1', at(0, 1)),
        createNode('cdn', 'cdn-1', at(1, 0)),
        createNode('storage', 'storage-1', at(2, 0)),
        createNode('load-balancer', 'load-balancer-1', at(1, 1), { instances: 2 }),
        createNode('service', 'service-1', at(2, 1), { instances: 24 }),
        createNode('cache', 'cache-1', at(3, 0), { instances: 2, hitRate: 90 }),
        createNode('database', 'database-1', at(3, 2), { instances: 3 }),
      ],
      [
        ['client-1', 'cdn-1'],
        ['cdn-1', 'storage-1'],
        ['client-1', 'load-balancer-1'],
        ['load-balancer-1', 'service-1'],
        ['service-1', 'cache-1'],
        ['service-1', 'database-1'],
      ],
    ),
  },
  {
    id: 'blank',
    name: 'Blank canvas',
    brief: 'Start from a single client and design anything you like. There are no goals to meet.',
    lesson: '',
    traffic: { rps: 1_000, mix: { static: 0.3, read: 0.6, write: 0.1 } },
    goals: null,
    start: design([createNode('client', 'client-1', at(0, 1))], []),
    solution: null,
  },
];

/** The same challenge laid out top to bottom, so it's readable on a phone. */
export function stacked(challenge: Challenge): Challenge {
  const turn = ({ nodes, edges }: Design): Design => ({
    nodes: nodes.map((node) => ({
      ...node,
      x: (node.y / ROW) * STACKED.column,
      y: (node.x / COLUMN) * STACKED.row,
    })),
    edges,
  });
  return {
    ...challenge,
    start: turn(challenge.start),
    solution: challenge.solution && turn(challenge.solution),
  };
}

export const FIRST_CHALLENGE = CHALLENGES[0] as Challenge;

export function getChallenge(id: string): Challenge {
  return CHALLENGES.find((challenge) => challenge.id === id) ?? FIRST_CHALLENGE;
}
