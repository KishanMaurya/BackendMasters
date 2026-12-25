import {
  COMPONENTS,
  isQueue,
  REQUEST_CLASSES,
  type ComponentKind,
  type RequestClass,
} from './catalog';
import { edgeId, inCallOrder, type Design, type DesignNode } from './design';

/**
 * A steady-state model of a design. Traffic flows from the client along the connections, each
 * component passes on what it can handle and refuses the rest, and then failures and waiting times
 * are added up on the way back. It answers "what gives way first, and what does that break?",
 * not "how many milliseconds exactly?".
 */

export interface Traffic {
  /** Requests a second. */
  rps: number;
  /** The share of each kind of request, adding up to 1. */
  mix: Record<RequestClass, number>;
}

/** Losing one instance, or all of them. */
export type Fault = 'one' | 'all';
export type Faults = Readonly<Record<string, Fault>>;

export type NodeStatus = 'idle' | 'ok' | 'busy' | 'overloaded' | 'down';

export interface NodeReport {
  /** Requests arriving each second. */
  rps: number;
  /** Load against capacity: 1 is full. Infinity when it's down. */
  load: number;
  /** Reads and writes as shares of that load, to say which one to fix. */
  writeLoad: number;
  status: NodeStatus;
  /** Queues only: jobs added to the backlog each second. */
  backlog: number;
  /** Whether a user is waiting for it, rather than it working in the background. */
  waitedFor: boolean;
}

export interface Simulation {
  /** The share of requests answered successfully, from 0 to 1. */
  success: number;
  /** Average time inside the system, for requests that succeed. */
  latencyMs: number;
  nodes: Map<string, NodeReport>;
  /** Requests a second along each connection. */
  edges: Map<string, number>;
}

/** Above this, a small rise in traffic makes waiting times climb quickly. */
export const BUSY = 0.7;
const CDN_HIT_RATE = 0.95;
const SEARCH_SHARE = 0.2;
/** Waiting time grows without limit as load nears 1, so it's capped at 20 times the idle time. */
const MAX_LOAD_FOR_LATENCY = 0.95;

interface Route {
  target: string;
  share: number;
  as: RequestClass;
}

/** One thing a component does for a request. It succeeds only if every step does. */
interface Step {
  routes: Route[];
  /** The share with nowhere to go. */
  unserved: number;
  /** Happens after the user has been answered. */
  background?: boolean;
}

/** Load balancers and gateways share traffic between instances. DNS alone points at one. */
export function reachedDirectly(design: Design, node: DesignNode): boolean {
  if (node.kind !== 'service') return false;
  return design.edges.some(({ source, target }) => {
    const kind = target === node.id && design.nodes.find(({ id }) => id === source)?.kind;
    return kind === 'client' || kind === 'cdn';
  });
}

/** The instances actually taking traffic. */
export function liveInstances(design: Design, node: DesignNode, fault?: Fault): number {
  if (fault === 'all') return 0;
  const lost = fault === 'one' ? 1 : 0;
  if (reachedDirectly(design, node)) return 1 - lost;
  return Math.max(0, node.instances - lost);
}

/** Load against capacity for a second's traffic. */
function loadOf(node: DesignNode, flow: Record<RequestClass, number>, live: number) {
  const { capacity } = COMPONENTS[node.kind];
  const total = flow.static + flow.read + flow.write;
  if (live === 0) return { load: total > 0 ? Infinity : 0, writeLoad: 0 };
  if (!capacity) return { load: 0, writeLoad: 0 };
  if (node.kind === 'database') {
    // Every replica repeats every write, so replicas only help with reads.
    const writeLoad = flow.write / (capacity.write * node.shards);
    const reads = (flow.read + flow.static) / (capacity.read * node.shards * live);
    return { load: writeLoad + reads, writeLoad };
  }
  const load = REQUEST_CLASSES.reduce((sum, kind) => sum + flow[kind] / capacity[kind], 0) / live;
  return { load, writeLoad: 0 };
}

const ENTRY_KINDS: readonly ComponentKind[] = ['load-balancer', 'gateway', 'service'];

class Planner {
  private readonly targets = new Map<string, DesignNode[]>();

  constructor(
    design: Design,
    private readonly live: ReadonlyMap<string, number>,
  ) {
    const byId = new Map(design.nodes.map((node) => [node.id, node]));
    for (const { source, target } of design.edges) {
      const node = byId.get(target);
      if (node) this.targets.set(source, [...(this.targets.get(source) ?? []), node]);
    }
  }

  steps(node: DesignNode, kind: RequestClass): Step[] {
    switch (node.kind) {
      case 'client':
        return [this.fromClient(node, kind)];
      case 'cdn':
        return [this.fromCdn(node, kind)];
      case 'load-balancer':
        return [this.balanced(this.to(node, ENTRY_KINDS), kind)];
      case 'gateway':
        // Routes by path, so each service gets its own share whether it's up or not.
        return [this.even(this.to(node, ENTRY_KINDS), kind)];
      case 'service':
        return this.fromService(node, kind);
      case 'kafka':
        return this.to(node, ['worker']).map((worker) => ({
          ...this.even([worker], 'write'),
          background: true,
        }));
      case 'rabbitmq':
        return [{ ...this.balanced(this.to(node, ['worker']), 'write'), background: true }];
      case 'worker':
        return (this.targets.get(node.id) ?? []).map((target) => this.even([target], 'write'));
      default:
        return [];
    }
  }

  private to(node: DesignNode, kinds: readonly ComponentKind[]): DesignNode[] {
    return (this.targets.get(node.id) ?? []).filter((target) => kinds.includes(target.kind));
  }

  /** Split equally, whether or not the targets are up. */
  private even(targets: DesignNode[], as: RequestClass, share = 1): Step {
    return {
      routes: targets.map(({ id }) => ({ target: id, share: share / targets.length, as })),
      unserved: targets.length === 0 ? share : 0,
    };
  }

  /** Split between instances that are up. */
  private balanced(targets: DesignNode[], as: RequestClass): Step {
    const instances = targets.map(({ id }) => this.live.get(id) ?? 0);
    const total = instances.reduce((sum, count) => sum + count, 0);
    if (total === 0) return { routes: [], unserved: 1 };
    return {
      routes: targets.map(({ id }, index) => ({
        target: id,
        share: (instances[index] ?? 0) / total,
        as,
      })),
      unserved: 0,
    };
  }

  private fromClient(node: DesignNode, kind: RequestClass): Step {
    const files = this.to(node, ['cdn', 'storage']);
    if (kind === 'static' && files.length > 0) return this.even(files, kind);
    const entries = this.to(node, ENTRY_KINDS);
    return this.even(entries.length > 0 ? entries : this.to(node, ['cdn']), kind);
  }

  private fromCdn(node: DesignNode, kind: RequestClass): Step {
    const entries = this.to(node, ENTRY_KINDS);
    if (kind !== 'static') return this.even(entries, kind);
    const origins = this.to(node, ['storage']);
    return this.even(origins.length > 0 ? origins : entries, kind, 1 - CDN_HIT_RATE);
  }

  private fromService(node: DesignNode, kind: RequestClass): Step[] {
    if (kind === 'static') {
      const storage = this.to(node, ['storage']);
      return storage.length > 0 ? [this.even(storage, kind)] : [];
    }

    const steps = this.to(node, ['service', 'load-balancer']).map((target) =>
      this.even([target], kind),
    );
    const databases = this.to(node, ['database']);

    if (kind === 'write') {
      const queues = this.to(node, ['kafka', 'rabbitmq']);
      steps.push(...queues.map((queue) => this.even([queue], kind)));
      const skipDatabase = node.queueWrites && queues.length > 0;
      if (databases.length > 0 && !skipDatabase) steps.push(this.even(databases, kind));
      return steps;
    }

    const search = this.to(node, ['search']);
    const lookups = search.length > 0 ? 1 - SEARCH_SHARE : 1;
    if (search.length > 0) steps.push(this.even(search, kind, SEARCH_SHARE));

    // A cache that's down is skipped, which sends every read to the database.
    const caches = this.to(node, ['cache']).filter(({ id }) => (this.live.get(id) ?? 0) > 0);
    if (caches.length > 0) steps.push(this.even(caches, kind, lookups));
    const hitRate = caches.reduce((sum, cache) => sum + cache.hitRate / 100, 0) / caches.length;
    const misses = caches.length > 0 ? lookups * (1 - hitRate) : lookups;
    if (databases.length > 0) steps.push(this.even(databases, kind, misses));
    return steps;
  }
}

function statusOf(rps: number, load: number, live: number): NodeStatus {
  if (live === 0) return 'down';
  if (rps === 0) return 'idle';
  if (load > 1) return 'overloaded';
  return load >= BUSY ? 'busy' : 'ok';
}

export function simulate(design: Design, traffic: Traffic, faults: Faults = {}): Simulation {
  const order = inCallOrder(design);
  const live = new Map(
    order.map((node) => [node.id, liveInstances(design, node, faults[node.id])]),
  );
  const planner = new Planner(design, live);
  const flows = new Map(order.map(({ id }) => [id, { static: 0, read: 0, write: 0 }]));
  const waitedFor = new Set<string>();
  const nodes = new Map<string, NodeReport>();
  const edges = new Map(design.edges.map((edge) => [edgeId(edge), 0]));
  const plans = new Map<string, Record<RequestClass, Step[]>>();

  // Down the connections: what reaches each component.
  for (const node of order) {
    const flow = flows.get(node.id) ?? { static: 0, read: 0, write: 0 };
    if (node.kind === 'client') {
      for (const kind of REQUEST_CLASSES) flow[kind] = traffic.rps * traffic.mix[kind];
      waitedFor.add(node.id);
    }
    const running = live.get(node.id) ?? 0;
    const { load, writeLoad } = loadOf(node, flow, running);
    const served = Math.min(1, 1 / load);
    const rps = flow.static + flow.read + flow.write;
    const plan = {
      static: planner.steps(node, 'static'),
      read: planner.steps(node, 'read'),
      write: planner.steps(node, 'write'),
    };
    plans.set(node.id, plan);
    nodes.set(node.id, {
      rps,
      load,
      writeLoad,
      status: statusOf(rps, load, running),
      backlog: 0,
      waitedFor: waitedFor.has(node.id),
    });

    for (const kind of REQUEST_CLASSES) {
      for (const step of plan[kind]) {
        for (const { target, share, as } of step.routes) {
          const passed = flow[kind] * served * share;
          const next = flows.get(target);
          if (!next || passed === 0) continue;
          next[as] += passed;
          const id = edgeId({ source: node.id, target });
          edges.set(id, (edges.get(id) ?? 0) + passed);
          if (waitedFor.has(node.id) && !step.background) waitedFor.add(target);
        }
      }
    }
  }

  // Back up again: how many requests succeed, and how long they take.
  const outcomes = new Map<string, Record<RequestClass, { success: number; latencyMs: number }>>();
  for (const node of [...order].reverse()) {
    const report = nodes.get(node.id);
    const plan = plans.get(node.id);
    if (!report || !plan) continue;
    const served = Math.min(1, 1 / report.load);
    const own =
      report.status === 'down'
        ? 0
        : COMPONENTS[node.kind].latencyMs / (1 - Math.min(report.load, MAX_LOAD_FOR_LATENCY));

    const outcomeOf = (kind: RequestClass) => {
      let success = report.status === 'down' ? 0 : served;
      let latencyMs = own;
      let undone = 0;
      for (const step of plan[kind]) {
        let lost = step.unserved;
        let waiting = 0;
        for (const { target, share, as } of step.routes) {
          const outcome = outcomes.get(target)?.[as];
          lost += share * (1 - (outcome?.success ?? 0));
          waiting += share * (outcome?.latencyMs ?? 0);
        }
        if (step.background) undone = Math.max(undone, lost);
        else {
          success *= Math.max(0, 1 - lost);
          latencyMs += waiting;
        }
      }
      return { success, latencyMs, undone };
    };

    const outcome = {
      static: outcomeOf('static'),
      read: outcomeOf('read'),
      write: outcomeOf('write'),
    };
    outcomes.set(node.id, outcome);
    if (isQueue(node.kind)) {
      const stuck = plan.write.length === 0 ? 1 : outcome.write.undone;
      report.backlog = report.rps * served * stuck;
    }
  }

  const client = order.find(({ kind }) => kind === 'client');
  const outcome = client && outcomes.get(client.id);
  if (!outcome) return { success: 0, latencyMs: 0, nodes, edges };
  let success = 0;
  let time = 0;
  for (const kind of REQUEST_CLASSES) {
    const answered = traffic.mix[kind] * outcome[kind].success;
    success += answered;
    time += answered * outcome[kind].latencyMs;
  }
  return { success, latencyMs: success > 0 ? time / success : 0, nodes, edges };
}
