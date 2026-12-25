import { COMPONENT_KINDS, COMPONENTS, isManaged, type ComponentKind } from './catalog';

export interface DesignNode {
  id: string;
  kind: ComponentKind;
  x: number;
  y: number;
  /** Copies running. For a database, the primary and its replicas. Always 1 when managed. */
  instances: number;
  /** Databases only: how many ways the data is split. Each shard has its own replicas. */
  shards: number;
  /** Caches only: the percentage of reads the cache can answer. */
  hitRate: number;
  /** App servers only: hand writes to a queue instead of saving them before answering. */
  queueWrites: boolean;
}

export interface DesignEdge {
  source: string;
  target: string;
}

export interface Design {
  nodes: DesignNode[];
  edges: DesignEdge[];
}

export const LIMITS = { nodes: 30, instances: 60, shards: 16, hitRate: 99 } as const;
export const DEFAULT_HIT_RATE = 80;

export function createNode(
  kind: ComponentKind,
  id: string,
  position: { x: number; y: number },
  settings: Partial<Pick<DesignNode, 'instances' | 'shards' | 'hitRate' | 'queueWrites'>> = {},
): DesignNode {
  return {
    id,
    kind,
    x: position.x,
    y: position.y,
    instances: 1,
    shards: 1,
    hitRate: DEFAULT_HIT_RATE,
    queueWrites: false,
    ...settings,
  };
}

export function edgeId({ source, target }: DesignEdge): string {
  return `${source}->${target}`;
}

/** Whether two designs are the same, whatever order their parts are listed in. */
export function sameDesign(a: Design, b: Design): boolean {
  if (a.nodes.length !== b.nodes.length || a.edges.length !== b.edges.length) return false;
  const edges = new Set(b.edges.map(edgeId));
  return (
    a.edges.every((edge) => edges.has(edgeId(edge))) &&
    a.nodes.every((node) => {
      const other = b.nodes.find(({ id }) => id === node.id);
      return (
        other !== undefined &&
        (Object.keys(node) as (keyof DesignNode)[]).every((key) => node[key] === other[key])
      );
    })
  );
}

/** The first free id for a kind, such as "service-2". */
export function nextId(kind: ComponentKind, taken: readonly string[]): string {
  let number = 1;
  while (taken.includes(`${kind}-${number}`)) number += 1;
  return `${kind}-${number}`;
}

/** Names as readers see them: numbered only when a design has several of a kind. */
export function nodeNames(nodes: readonly Pick<DesignNode, 'id' | 'kind'>[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const kind of COMPONENT_KINDS) {
    const same = nodes.filter((node) => node.kind === kind);
    same.forEach((node, index) => {
      const { name } = COMPONENTS[kind];
      names.set(node.id, same.length > 1 ? `${name} ${index + 1}` : name);
    });
  }
  return names;
}

/** Roughly the space a component takes on the canvas, with room around it. */
const FOOTPRINT = { width: 200, height: 100 };

/** The nearest clear space at or below a position, so new components don't land on others. */
export function freeSpot(
  taken: readonly { x: number; y: number }[],
  start: { x: number; y: number },
): { x: number; y: number } {
  const spot = { x: Math.round(start.x), y: Math.round(start.y) };
  const blocked = () =>
    taken.some(
      ({ x, y }) =>
        Math.abs(x - spot.x) < FOOTPRINT.width && Math.abs(y - spot.y) < FOOTPRINT.height,
    );
  while (blocked()) spot.y += FOOTPRINT.height;
  return spot;
}

/** Whether `from` can reach `to` by following connections. */
function reaches(edges: readonly DesignEdge[], from: string, to: string): boolean {
  const seen = new Set<string>();
  const waiting = [from];
  for (let id = waiting.pop(); id !== undefined; id = waiting.pop()) {
    if (id === to) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const edge of edges) if (edge.source === id) waiting.push(edge.target);
  }
  return false;
}

/** Why two components can't be connected, or null when they can. */
export function connectionProblem(
  {
    nodes,
    edges,
  }: { nodes: readonly Pick<DesignNode, 'id' | 'kind'>[]; edges: readonly DesignEdge[] },
  source: string,
  target: string,
): string | null {
  const from = nodes.find((node) => node.id === source);
  const to = nodes.find((node) => node.id === target);
  if (!from || !to) return 'That component isn’t in the design.';
  if (source === target) return 'A component can’t connect to itself.';
  if (edges.some((edge) => edge.source === source && edge.target === target))
    return 'Those are already connected.';
  if (!COMPONENTS[from.kind].targets.includes(to.kind))
    return `${COMPONENTS[from.kind].name} doesn’t call ${COMPONENTS[to.kind].name} directly.`;
  if (reaches(edges, target, source)) return 'That would send requests round in a loop.';
  return null;
}

/** Every component before the ones it calls. Designs never contain loops. */
export function inCallOrder({ nodes, edges }: Design): DesignNode[] {
  const waitingFor = new Map(nodes.map(({ id }) => [id, 0]));
  for (const { target } of edges) waitingFor.set(target, (waitingFor.get(target) ?? 0) + 1);
  const ready = nodes.filter(({ id }) => waitingFor.get(id) === 0);
  const ordered: DesignNode[] = [];
  for (let node = ready.shift(); node; node = ready.shift()) {
    ordered.push(node);
    for (const edge of edges) {
      if (edge.source !== node.id) continue;
      const left = (waitingFor.get(edge.target) ?? 0) - 1;
      waitingFor.set(edge.target, left);
      const target = nodes.find(({ id }) => id === edge.target);
      if (left === 0 && target) ready.push(target);
    }
  }
  return ordered;
}

function whole(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? value
    : null;
}

function parseNode(value: unknown): DesignNode | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, kind, x, y, instances, shards, hitRate, queueWrites } = value as Record<
    string,
    unknown
  >;
  if (typeof id !== 'string' || id.length === 0 || id.length > 40) return null;
  const known = COMPONENT_KINDS.find((candidate) => candidate === kind);
  if (!known || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const count = whole(instances, 1, isManaged(known) ? 1 : LIMITS.instances);
  const split = whole(shards, 1, LIMITS.shards);
  const hits = whole(hitRate, 0, LIMITS.hitRate);
  if (count === null || split === null || hits === null || typeof queueWrites !== 'boolean')
    return null;
  return {
    id,
    kind: known,
    x: x as number,
    y: y as number,
    instances: count,
    shards: split,
    hitRate: hits,
    queueWrites,
  };
}

/** Reads a stored design. Anything that isn't a whole, valid design gives null. */
export function parseDesign(value: unknown): Design | null {
  if (typeof value !== 'object' || value === null) return null;
  const { nodes, edges } = value as Record<string, unknown>;
  if (!Array.isArray(nodes) || !Array.isArray(edges) || nodes.length > LIMITS.nodes) return null;

  const design: Design = { nodes: [], edges: [] };
  for (const item of nodes) {
    const node = parseNode(item);
    if (!node || design.nodes.some(({ id }) => id === node.id)) return null;
    design.nodes.push(node);
  }
  if (design.nodes.filter(({ kind }) => kind === 'client').length !== 1) return null;

  for (const item of edges) {
    if (typeof item !== 'object' || item === null) return null;
    const { source, target } = item as Record<string, unknown>;
    if (typeof source !== 'string' || typeof target !== 'string') return null;
    // Also refuses loops, which the simulation relies on.
    if (connectionProblem(design, source, target)) return null;
    design.edges.push({ source, target });
  }
  return design;
}
