import { CHALLENGES, FIRST_CHALLENGE } from './challenges';
import {
  connectionProblem,
  freeSpot,
  createNode,
  inCallOrder,
  nextId,
  nodeNames,
  parseDesign,
  sameDesign,
} from './design';
import { formatPercent, formatRate } from './format';
import { EMPTY_LAB, MAX_SAVED, parseLab, withDraft, withoutSaved, withSaved } from './saved';

const origin = { x: 0, y: 0 };
const nodes = [
  createNode('client', 'client-1', origin),
  createNode('service', 'service-1', origin),
  createNode('service', 'service-2', origin),
  createNode('database', 'database-1', origin),
];

describe('connectionProblem', () => {
  const edges = [{ source: 'service-1', target: 'service-2' }];

  it('allows calls that make sense', () => {
    expect(connectionProblem({ nodes, edges }, 'client-1', 'service-1')).toBeNull();
  });

  it.each([
    ['client-1', 'database-1', 'directly'],
    ['service-1', 'service-1', 'itself'],
    ['service-1', 'service-2', 'already'],
    ['service-2', 'service-1', 'loop'],
    ['service-1', 'missing', 'isn’t in the design'],
  ])('refuses %s to %s', (source, target, reason) => {
    expect(connectionProblem({ nodes, edges }, source, target)).toContain(reason);
  });
});

it('puts every component before the ones it calls', () => {
  const edges = [
    { source: 'service-2', target: 'database-1' },
    { source: 'service-1', target: 'service-2' },
    { source: 'client-1', target: 'service-1' },
  ];
  expect(inCallOrder({ nodes: [...nodes].reverse(), edges }).map(({ id }) => id)).toEqual([
    'client-1',
    'service-1',
    'service-2',
    'database-1',
  ]);
});

it('reuses the first free id, and numbers names only when needed', () => {
  expect(nextId('service', ['service-1', 'service-3'])).toBe('service-2');
  expect([...nodeNames(nodes).values()]).toEqual([
    'Client',
    'App server 1',
    'App server 2',
    'Database',
  ]);
});

it('compares designs whatever order their parts are in', () => {
  const { start } = FIRST_CHALLENGE;
  const shuffled = {
    nodes: [...start.nodes].reverse().map(({ x, y, ...rest }) => ({ y, x, ...rest })),
    edges: [...start.edges].reverse(),
  };
  expect(sameDesign(start, shuffled)).toBe(true);
  const [first, ...others] = shuffled.nodes;
  if (!first) throw new Error('The challenge has components');
  expect(sameDesign(start, { ...shuffled, nodes: [{ ...first, instances: 9 }, ...others] })).toBe(
    false,
  );
  expect(sameDesign(start, { ...start, edges: start.edges.slice(1) })).toBe(false);
});

it('finds room for a new component', () => {
  expect(freeSpot([], { x: 10.4, y: 20 })).toEqual({ x: 10, y: 20 });
  expect(freeSpot([origin, { x: 0, y: 100 }], origin)).toEqual({ x: 0, y: 200 });
});

describe('parseDesign', () => {
  const { start } = FIRST_CHALLENGE;

  it('keeps a valid design through storage', () => {
    for (const challenge of CHALLENGES) {
      expect(parseDesign(JSON.parse(JSON.stringify(challenge.start)))).toEqual(challenge.start);
    }
  });

  it.each([
    ['null', null],
    [
      'a loop',
      {
        nodes,
        edges: [
          ...['1', '2'].map((n) => ({
            source: `service-${n}`,
            target: `service-${n === '1' ? '2' : '1'}`,
          })),
        ],
      },
    ],
    ['no client', { nodes: nodes.slice(1), edges: [] }],
    ['two clients', { nodes: [...nodes, createNode('client', 'client-2', origin)], edges: [] }],
    ['a repeated id', { nodes: [...nodes, nodes[1]], edges: [] }],
    [
      'an unknown kind',
      { nodes: [...nodes, { ...nodes[1], id: 'x', kind: 'mainframe' }], edges: [] },
    ],
    ['zero instances', { nodes: [{ ...nodes[1], instances: 0 }, nodes[0]], edges: [] }],
    [
      'a fraction of an instance',
      { nodes: [{ ...nodes[1], instances: 1.5 }, nodes[0]], edges: [] },
    ],
    ['a missing position', { nodes: [{ ...nodes[1], x: null }, nodes[0]], edges: [] }],
  ])('refuses %s', (_, value) => {
    expect(parseDesign(value)).toBeNull();
  });

  it('drops only the damaged designs from storage', () => {
    const raw = JSON.stringify({
      v: 1,
      drafts: { 'first-launch': start, 'url-shortener': { nodes: [] }, unknown: start },
      saved: [
        { id: 'a', name: 'Mine', challenge: 'blank', design: start },
        { id: 'b', name: 'Bad', challenge: 'blank', design: {} },
      ],
    });
    const lab = parseLab(raw);
    expect(Object.keys(lab.drafts)).toEqual(['first-launch']);
    expect(lab.saved.map(({ id }) => id)).toEqual(['a']);
    expect(parseLab('not json')).toBe(EMPTY_LAB);
    expect(parseLab('{"v":2}')).toBe(EMPTY_LAB);
  });
});

describe('saved designs', () => {
  const { start } = FIRST_CHALLENGE;
  const item = (id: string, name = id) => ({ id, name, challenge: 'blank', design: start });

  it('replaces a design saved under the same name, and keeps the newest', () => {
    const lab = withSaved(withSaved(EMPTY_LAB, item('a', 'Shop')), item('b', 'Shop'));
    expect(lab.saved.map(({ id }) => id)).toEqual(['b']);
    const full = Array.from({ length: MAX_SAVED + 3 }, (_, index) => item(String(index))).reduce(
      withSaved,
      EMPTY_LAB,
    );
    expect(full.saved).toHaveLength(MAX_SAVED);
    expect(full.saved[0]?.id).toBe(String(MAX_SAVED + 2));
    expect(withoutSaved(lab, 'b').saved).toEqual([]);
  });

  it('forgets a draft when it’s reset', () => {
    const lab = withDraft(EMPTY_LAB, 'blank', start);
    expect(lab.drafts.blank).toBe(start);
    expect(withDraft(lab, 'blank', null).drafts).toEqual({});
  });
});

describe('formatting', () => {
  it.each([
    [0, '0'],
    [949.6, '950'],
    [999.7, '1k'],
    [4_812, '4.8k'],
    [120_400, '120k'],
    [1_240_000, '1.2M'],
  ])('shortens %d to %s', (rate, text) => expect(formatRate(rate)).toBe(text));

  it('never rounds failures away', () => {
    expect(formatPercent(0.9999)).toBe('99.9%');
    expect(formatPercent(1)).toBe('100%');
    expect(formatPercent(2.4)).toBe('240%');
  });
});
