import { createNode, type Design, type DesignNode } from './design';
import { breakingPoint } from './insights';
import { simulate, type Traffic } from './simulate';

const READS: Traffic['mix'] = { static: 0, read: 1, write: 0 };
const WRITES: Traffic['mix'] = { static: 0, read: 0, write: 1 };
const FILES: Traffic['mix'] = { static: 1, read: 0, write: 0 };
const origin = { x: 0, y: 0 };

function build(nodes: DesignNode[], links: [string, string][]): Design {
  return { nodes, edges: links.map(([source, target]) => ({ source, target })) };
}

function threeTier(service: number, database: Partial<DesignNode> = {}): Design {
  return build(
    [
      createNode('client', 'client', origin),
      createNode('load-balancer', 'lb', origin, { instances: 2 }),
      createNode('service', 'app', origin, { instances: service }),
      createNode('database', 'db', origin, database),
    ],
    [
      ['client', 'lb'],
      ['lb', 'app'],
      ['app', 'db'],
    ],
  );
}

describe('simulate', () => {
  it('serves everything below capacity', () => {
    const { success, nodes } = simulate(threeTier(4), { rps: 2_000, mix: READS });
    expect(success).toBe(1);
    expect(nodes.get('app')).toMatchObject({ rps: 2_000, load: 0.5, status: 'ok' });
    expect(nodes.get('db')).toMatchObject({ rps: 2_000, load: 0.4 });
  });

  it('refuses what a component can’t handle, and spares the ones behind it', () => {
    const { success, nodes } = simulate(threeTier(1), { rps: 4_000, mix: READS });
    expect(success).toBeCloseTo(0.25);
    expect(nodes.get('app')?.status).toBe('overloaded');
    expect(nodes.get('db')?.rps).toBeCloseTo(1_000);
  });

  it('waits longer as load rises', () => {
    const quiet = simulate(threeTier(10), { rps: 100, mix: READS }).latencyMs;
    const loaded = simulate(threeTier(10), { rps: 4_500, mix: READS }).latencyMs;
    expect(loaded).toBeGreaterThan(quiet * 2);
  });

  it('gives replicas credit for reads but not for writes', () => {
    const reads = (instances: number) => breakingPoint(threeTier(60, { instances }), READS);
    const writes = (settings: Partial<DesignNode>) =>
      breakingPoint(threeTier(60, settings), WRITES);
    expect(reads(1)).toBeCloseTo(5_000);
    expect(reads(3)).toBeCloseTo(15_000);
    expect(writes({ instances: 3 })).toBeCloseTo(1_000);
    expect(writes({ shards: 3 })).toBeCloseTo(3_000);
  });

  it('sends every read to the database when the cache is lost', () => {
    const design = threeTier(20);
    design.nodes.push(createNode('cache', 'cache', origin, { hitRate: 90 }));
    design.edges.push({ source: 'app', target: 'cache' });
    const traffic = { rps: 15_000, mix: READS };

    const healthy = simulate(design, traffic);
    expect(healthy.success).toBe(1);
    expect(healthy.nodes.get('db')?.rps).toBeCloseTo(1_500);

    const broken = simulate(design, traffic, { cache: 'all' });
    expect(broken.nodes.get('db')?.rps).toBeCloseTo(15_000);
    expect(broken.success).toBeCloseTo(1 / 3);
  });

  it('steers a load balancer round a dead service, but not a gateway', () => {
    const pair = (entry: 'load-balancer' | 'gateway') =>
      build(
        [
          createNode('client', 'client', origin),
          createNode(entry, 'entry', origin),
          createNode('service', 'a', origin),
          createNode('service', 'b', origin),
        ],
        [
          ['client', 'entry'],
          ['entry', 'a'],
          ['entry', 'b'],
        ],
      );
    const traffic = { rps: 100, mix: READS };
    expect(simulate(pair('load-balancer'), traffic, { a: 'all' }).success).toBe(1);
    expect(simulate(pair('gateway'), traffic, { a: 'all' }).success).toBeCloseTo(0.5);
  });

  it('uses one instance when clients reach a service directly', () => {
    const design = build(
      [
        createNode('client', 'client', origin),
        createNode('service', 'app', origin, { instances: 9 }),
      ],
      [['client', 'app']],
    );
    expect(breakingPoint(design, READS)).toBeCloseTo(1_000);
  });

  it('serves cached files from the CDN even with the origin down', () => {
    const design = build(
      [
        createNode('client', 'client', origin),
        createNode('cdn', 'cdn', origin),
        createNode('storage', 'files', origin),
      ],
      [
        ['client', 'cdn'],
        ['cdn', 'files'],
      ],
    );
    const traffic = { rps: 1_000, mix: FILES };
    expect(simulate(design, traffic).nodes.get('files')?.rps).toBeCloseTo(50);
    expect(simulate(design, traffic, { files: 'all' }).success).toBeCloseTo(0.95);
    expect(simulate(design, traffic, { cdn: 'all' }).success).toBe(0);
  });

  describe('with a queue', () => {
    const queued = (kind: 'kafka' | 'rabbitmq', workers: number) =>
      build(
        [
          createNode('client', 'client', origin),
          createNode('load-balancer', 'lb', origin),
          createNode('service', 'app', origin, { instances: 5, queueWrites: true }),
          createNode(kind, 'queue', origin),
          createNode('worker', 'w1', origin, { instances: workers }),
          createNode('worker', 'w2', origin, { instances: workers }),
          createNode('database', 'db', origin),
        ],
        [
          ['client', 'lb'],
          ['lb', 'app'],
          ['app', 'db'],
          ['app', 'queue'],
          ['queue', 'w1'],
          ['queue', 'w2'],
          ['w1', 'db'],
        ],
      );

    it('accepts a spike the workers can’t keep up with, and reports the backlog', () => {
      const { success, nodes } = simulate(queued('rabbitmq', 2), { rps: 3_000, mix: WRITES });
      expect(success).toBe(1);
      expect(nodes.get('queue')?.backlog).toBeCloseTo(2_600);
      expect(nodes.get('w1')?.waitedFor).toBe(false);
      expect(nodes.get('db')?.rps).toBeCloseTo(200);
    });

    it('gives every Kafka worker group all the events, and splits RabbitMQ jobs', () => {
      const traffic = { rps: 100, mix: WRITES };
      expect(simulate(queued('kafka', 2), traffic).nodes.get('w1')?.rps).toBeCloseTo(100);
      expect(simulate(queued('rabbitmq', 2), traffic).nodes.get('w1')?.rps).toBeCloseTo(50);
    });

    it('keeps answering while the workers are down', () => {
      const down = { w1: 'all', w2: 'all' } as const;
      const { success, nodes } = simulate(queued('rabbitmq', 2), { rps: 100, mix: WRITES }, down);
      expect(success).toBe(1);
      expect(nodes.get('queue')?.backlog).toBeCloseTo(100);
    });

    it('fails writes when the queue itself is down', () => {
      const { success } = simulate(queued('kafka', 2), { rps: 100, mix: WRITES }, { queue: 'all' });
      expect(success).toBe(0);
    });
  });

  it('answers nothing without a connection from the client', () => {
    const design = build([createNode('client', 'client', origin)], []);
    expect(simulate(design, { rps: 100, mix: READS }).success).toBe(0);
    expect(breakingPoint(design, READS)).toBe(0);
  });
});
