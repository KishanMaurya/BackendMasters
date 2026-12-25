import { COMPONENTS, isManaged, isQueue } from './catalog';
import { nodeNames, type Design, type DesignNode } from './design';
import { formatPercent, formatRate } from './format';
import {
  BUSY,
  reachedDirectly,
  simulate,
  type Faults,
  type Simulation,
  type Traffic,
} from './simulate';

/** Turns a simulation into what an engineer would say about it. */

/** Three nines: fewer than one request in a thousand fails. */
export const HEALTHY = 0.999;

export interface Finding {
  tone: 'bad' | 'warn' | 'good';
  title: string;
  advice: string;
  /** The component it's about, so the reader can jump to it. */
  nodeId?: string;
}

export interface Goals {
  /** The most instances the design may run, managed services aside. */
  maxInstances: number;
  maxLatencyMs?: number;
}

export interface GoalResult {
  label: string;
  met: boolean;
  detail: string;
}

/** What you'd be running and paying for by the machine. */
export function instanceCount({ nodes }: Design): number {
  return nodes
    .filter(({ kind }) => !isManaged(kind))
    .reduce((sum, { instances, shards }) => sum + instances * shards, 0);
}

/**
 * The most traffic a design takes before requests fail, or null when nothing in it has a limit.
 * Load rises in proportion to traffic, so one quiet second is enough to work it out.
 */
export function breakingPoint(
  design: Design,
  mix: Traffic['mix'],
  faults: Faults = {},
): number | null {
  const { success, nodes } = simulate(design, { rps: 1, mix }, faults);
  if (success < HEALTHY) return 0;
  const loads = [...nodes.values()].filter(({ waitedFor }) => waitedFor).map(({ load }) => load);
  const heaviest = Math.max(0, ...loads);
  return heaviest === 0 ? null : 1 / heaviest;
}

/** Components that break the system when a single instance is lost. */
export function singlePointsOfFailure(design: Design, traffic: Traffic): DesignNode[] {
  return design.nodes.filter(
    ({ id, kind }) =>
      !isManaged(kind) && simulate(design, traffic, { [id]: 'one' }).success < HEALTHY,
  );
}

export function checkGoals(goals: Goals, design: Design, traffic: Traffic): GoalResult[] {
  const { success, latencyMs } = simulate(design, traffic);
  const fragile = singlePointsOfFailure(design, traffic);
  const names = nodeNames(design.nodes);
  const instances = instanceCount(design);

  const results: GoalResult[] = [
    {
      label: `Handles ${formatRate(traffic.rps)} requests a second`,
      met: success >= HEALTHY,
      detail: `${formatPercent(success)} succeed`,
    },
    {
      label: 'Survives losing any one instance',
      met: success >= HEALTHY && fragile.length === 0,
      detail:
        fragile.length > 0
          ? `Breaks without ${fragile.map(({ id }) => names.get(id)).join(', ')}`
          : success >= HEALTHY
            ? 'No single loss breaks it'
            : 'Fix the traffic first',
    },
    {
      label: `Uses ${goals.maxInstances} instances or fewer`,
      met: instances <= goals.maxInstances,
      detail: `${instances} running`,
    },
  ];
  if (goals.maxLatencyMs !== undefined) {
    results.push({
      label: `Answers in ${goals.maxLatencyMs} ms or less on average`,
      met: success > 0 && latencyMs <= goals.maxLatencyMs,
      detail: success > 0 ? `${Math.round(latencyMs)} ms` : 'Nothing is answered',
    });
  }
  return results;
}

/** Enough instances to run below the busy line. */
function instancesNeeded(node: DesignNode, load: number, live: number): number {
  return Math.max(node.instances + 1, Math.ceil((load * live) / BUSY));
}

function overloadAdvice(design: Design, node: DesignNode, load: number, writeLoad: number): string {
  if (node.kind === 'database') {
    if (writeLoad > load / 2) {
      return 'Writes are the problem, and replicas repeat every write, so they won’t help. Split the data into shards, or queue writes and save them at a steady pace.';
    }
    return design.nodes.some(({ kind }) => kind === 'cache')
      ? 'Reads are the problem. Raise the cache’s hit rate, or add replicas to share the reads.'
      : 'Reads are the problem. Put a cache in front, or add replicas to share the reads.';
  }
  if (node.kind === 'service') {
    const direct = reachedDirectly(design, node);
    if (direct) {
      return 'Clients reach it directly, so only one instance ever gets traffic. Put a load balancer in front, then add instances.';
    }
  }
  return `Run about ${instancesNeeded(node, load, node.instances)} instances to leave some headroom.`;
}

function nodeFindings(design: Design, simulation: Simulation): Finding[] {
  const names = nodeNames(design.nodes);
  const findings: Finding[] = [];

  for (const node of design.nodes) {
    const report = simulation.nodes.get(node.id);
    const name = names.get(node.id) ?? COMPONENTS[node.kind].name;
    if (!report || node.kind === 'client') continue;

    if (report.status === 'down') {
      findings.push({
        tone: 'bad',
        nodeId: node.id,
        title: `${name} is down`,
        advice: COMPONENTS[node.kind].whenItFails,
      });
    } else if (report.status === 'overloaded') {
      const background = !report.waitedFor;
      findings.push({
        tone: background ? 'warn' : 'bad',
        nodeId: node.id,
        title: background
          ? `${name} can’t keep up`
          : `${name} is over capacity, at ${formatPercent(report.load)}`,
        advice: background
          ? 'It works in the background, so jobs wait rather than fail. That’s fine for a short spike, but add instances if the traffic is here to stay.'
          : overloadAdvice(design, node, report.load, report.writeLoad),
      });
    } else if (report.status === 'busy') {
      findings.push({
        tone: 'warn',
        nodeId: node.id,
        title: `${name} is busy, at ${formatPercent(report.load)}`,
        advice:
          'It copes for now, but waiting times climb fast from here, and a spike would tip it over.',
      });
    } else if (report.status === 'idle' && !design.edges.some(({ target }) => target === node.id)) {
      findings.push({
        tone: 'warn',
        nodeId: node.id,
        title: `${name} isn’t connected`,
        advice:
          'Nothing calls it, so it gets no traffic. Draw a line to it from the component that should use it.',
      });
    }

    const passesOn = ['cdn', 'load-balancer', 'gateway'].includes(node.kind);
    const connected = design.edges.some(({ source }) => source === node.id);
    if (passesOn && !connected && report.rps > 0 && report.status !== 'down') {
      findings.push({
        tone: 'bad',
        nodeId: node.id,
        title: `${name} has nowhere to send requests`,
        advice:
          node.kind === 'cdn'
            ? 'It only caches files and passes the rest on. Connect it to object storage or an app server.'
            : 'It only passes traffic on. Connect it to an app server.',
      });
    }

    if (isQueue(node.kind) && report.rps > 0) {
      const workers = design.edges.some(({ source }) => source === node.id);
      if (!workers) {
        findings.push({
          tone: 'warn',
          nodeId: node.id,
          title: `Nothing reads from ${name}`,
          advice: 'Jobs go in and never come out. Connect a worker to it.',
        });
      } else if (report.backlog >= 1) {
        findings.push({
          tone: 'warn',
          nodeId: node.id,
          title: `${name}’s backlog grows by ${formatRate(report.backlog)} jobs a second`,
          advice:
            'Users have their answer already, but the work behind it is falling further behind.',
        });
      }
    }
  }
  return findings;
}

const TONE_ORDER = { bad: 0, warn: 1, good: 2 } as const;

/** What stands out about a design right now, most serious first. */
export function findingsFor(design: Design, traffic: Traffic, faults: Faults): Finding[] {
  const simulation = simulate(design, traffic, faults);
  const client = design.nodes.find(({ kind }) => kind === 'client');
  if (client && !design.edges.some(({ source }) => source === client.id)) {
    return [
      {
        tone: 'bad',
        nodeId: client.id,
        title: 'The client isn’t connected to anything',
        advice: 'Add an app server, and connect the client to it.',
      },
    ];
  }

  const findings = nodeFindings(design, simulation);

  const stores = design.nodes.filter(({ kind }) => kind === 'database');
  const reached = stores.some(({ id }) => (simulation.nodes.get(id)?.rps ?? 0) > 0);
  if (!reached && traffic.mix.write > 0 && simulation.success >= HEALTHY) {
    findings.push({
      tone: 'bad',
      title: 'Nothing is saved',
      advice:
        'Requests succeed, but no write reaches a database. Connect one to an app server or a worker.',
    });
  }

  // Only worth saying while things work: once requests fail, that's the news.
  if (simulation.success >= HEALTHY && Object.keys(faults).length === 0) {
    const names = nodeNames(design.nodes);
    for (const { id, kind, instances } of singlePointsOfFailure(design, traffic)) {
      findings.push({
        tone: 'warn',
        nodeId: id,
        title: `Losing one ${names.get(id)} would cause errors`,
        advice:
          instances === 1
            ? kind === 'service'
              ? 'There’s only one. Run more, behind a load balancer.'
              : 'There’s only one. Run at least two.'
            : 'The instances left couldn’t take the extra load. Add one more.',
      });
    }
  }

  if (findings.length === 0) {
    findings.push({
      tone: 'good',
      title: 'This design is holding up',
      advice: 'Raise the traffic or take something down to find its limit.',
    });
  }
  return findings.sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
}
