import { CHALLENGES, getChallenge, stacked } from './challenges';
import { freeSpot, parseDesign } from './design';
import { checkGoals, findingsFor, instanceCount, singlePointsOfFailure } from './insights';

const scored = CHALLENGES.filter((challenge) => challenge.goals !== null);

describe('challenges', () => {
  it('has unique ids, and mixes that add up', () => {
    expect(new Set(CHALLENGES.map(({ id }) => id)).size).toBe(CHALLENGES.length);
    for (const { traffic } of CHALLENGES) {
      const { static: files, read, write } = traffic.mix;
      expect(files + read + write).toBeCloseTo(1);
    }
  });

  it.each(CHALLENGES)('$name uses only connections a reader could draw', ({ start, solution }) => {
    expect(parseDesign(start)).toEqual(start);
    if (solution) expect(parseDesign(solution)).toEqual(solution);
  });

  it.each(scored)('$name isn’t solved at the start', ({ goals, start, traffic }) => {
    const results = goals ? checkGoals(goals, start, traffic) : [];
    expect(results.some(({ met }) => !met)).toBe(true);
  });

  it.each(scored)('$name can be solved', ({ goals, solution, traffic }) => {
    const results = goals && solution ? checkGoals(goals, solution, traffic) : [];
    expect(results.filter(({ met }) => !met)).toEqual([]);
    expect(results.length).toBeGreaterThan(0);
  });

  it.each(CHALLENGES)('$name has room between components when stacked', (challenge) => {
    const { start, solution } = stacked(challenge);
    for (const { nodes } of solution ? [start, solution] : [start]) {
      for (const node of nodes) {
        const others = nodes.filter(({ id }) => id !== node.id);
        expect(freeSpot(others, node)).toEqual({ x: node.x, y: node.y });
      }
    }
  });

  it('makes the flash sale too tight for sharding', () => {
    const { goals, start, traffic } = getChallenge('flash-sale');
    if (!goals) throw new Error('The flash sale has goals');
    const sharded = (shards: number) => ({
      ...start,
      nodes: start.nodes.map((node) => (node.kind === 'database' ? { ...node, shards } : node)),
    });
    const handles = [2, 3, 4, 5].find(
      (shards) => checkGoals(goals, sharded(shards), traffic)[0]?.met,
    );
    expect(handles).toBeDefined();
    expect(instanceCount(sharded(handles ?? 0))).toBeGreaterThan(goals.maxInstances);
  });

  it('can’t solve the URL shortener with replicas alone', () => {
    const { goals, start, traffic } = getChallenge('url-shortener');
    if (!goals) throw new Error('The URL shortener has goals');
    const affordable = goals.maxInstances - 2;
    for (let replicas = 1; replicas < affordable; replicas += 1) {
      const nodes = start.nodes.map((node) => {
        if (node.kind === 'database') return { ...node, instances: replicas };
        if (node.kind === 'service') return { ...node, instances: affordable - replicas };
        return node;
      });
      const results = checkGoals(goals, { ...start, nodes }, traffic);
      expect(results.every(({ met }) => met)).toBe(false);
    }
  });

  it('falls back to the first challenge for an unknown id', () => {
    expect(getChallenge('nope')).toBe(CHALLENGES[0]);
  });
});

describe('findingsFor', () => {
  it('says why one server isn’t enough', () => {
    const { start, traffic } = getChallenge('first-launch');
    const [first] = findingsFor(start, traffic, {});
    expect(first).toMatchObject({ tone: 'bad', nodeId: 'service-1' });
    expect(first?.advice).toContain('load balancer');
  });

  it('blames writes, and doesn’t suggest replicas for them', () => {
    const { start, traffic } = getChallenge('flash-sale');
    const database = findingsFor(start, traffic, {}).find(({ nodeId }) => nodeId === 'database-1');
    expect(database?.advice).toContain('shards');
  });

  it('starts a blank canvas with what to do first', () => {
    const { start, traffic } = getChallenge('blank');
    expect(findingsFor(start, traffic, {})).toHaveLength(1);
  });

  it('says when requests reach a dead end', () => {
    const { start, traffic } = getChallenge('url-shortener');
    const deadEnd = { ...start, edges: start.edges.slice(0, 1) };
    const [first] = findingsFor(deadEnd, traffic, {});
    expect(first).toMatchObject({ tone: 'bad', nodeId: 'load-balancer-1' });
  });

  it('names what a single failure would break', () => {
    const { solution, traffic } = getChallenge('url-shortener');
    if (!solution) throw new Error('The URL shortener has a solution');
    expect(singlePointsOfFailure(solution, traffic)).toEqual([]);
    const oneCache = {
      ...solution,
      nodes: solution.nodes.map((node) =>
        node.kind === 'cache' ? { ...node, instances: 1 } : node,
      ),
    };
    expect(singlePointsOfFailure(oneCache, traffic).map(({ id }) => id)).toEqual(['cache-1']);
  });

  it('notices when nothing is saved', () => {
    const { start, traffic } = getChallenge('first-launch');
    const noDatabase = {
      nodes: start.nodes.filter(({ kind }) => kind !== 'database'),
      edges: start.edges.filter(({ target }) => target !== 'database-1'),
    };
    const titles = findingsFor(noDatabase, { ...traffic, rps: 100 }, {}).map(({ title }) => title);
    expect(titles).toContain('Nothing is saved');
  });
});
