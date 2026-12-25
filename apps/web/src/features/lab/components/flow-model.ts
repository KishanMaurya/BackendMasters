import type { Edge, Node } from '@xyflow/react';
import { chooseHandles } from '@/features/architecture/graph';
import { isQueue } from '../catalog';
import { edgeId, nodeNames, type Design, type DesignNode } from '../design';
import { formatRate } from '../format';
import type { Simulation } from '../simulate';

/** Converts between a design and what React Flow draws. The canvas holds the working copy. */

export type LabNode = Node<{ settings: Omit<DesignNode, 'id' | 'x' | 'y'> }, 'component'>;

export function toFlowNode({ id, x, y, ...settings }: DesignNode): LabNode {
  return {
    id,
    type: 'component',
    position: { x, y },
    data: { settings },
    deletable: settings.kind !== 'client',
  };
}

export function toFlowEdges(design: Design): Edge[] {
  return design.edges.map((edge) => ({ id: edgeId(edge), ...edge }));
}

export function toDesign(nodes: readonly LabNode[], edges: readonly Edge[]): Design {
  return {
    nodes: nodes.map(({ id, position, data }) => ({
      id,
      x: Math.round(position.x),
      y: Math.round(position.y),
      ...data.settings,
    })),
    edges: edges.map(({ source, target }) => ({ source, target })),
  };
}

/** Connections as drawn: their traffic, and thicker the more they carry. */
export function decorateEdges(
  edges: readonly Edge[],
  design: Design,
  simulation: Simulation,
): Edge[] {
  const byId = new Map(design.nodes.map((node) => [node.id, node]));
  const names = nodeNames(design.nodes);
  const busiest = Math.max(1, ...simulation.edges.values());

  return edges.flatMap((edge) => {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) return [];
    const rate = simulation.edges.get(edgeId(edge)) ?? 0;
    const report = simulation.nodes.get(edge.target);
    const failing =
      report?.status === 'down' || (report?.status === 'overloaded' && report.waitedFor);
    return {
      ...edge,
      ...chooseHandles(source, target),
      // Dashed and moving means nobody is waiting, as elsewhere on the site.
      animated: rate > 0 && (isQueue(source.kind) || isQueue(target.kind)),
      ...(rate > 0 ? { label: `${formatRate(rate)}/s` } : {}),
      ariaLabel: `${names.get(source.id)} to ${names.get(target.id)}, ${formatRate(rate)} requests a second`,
      style: {
        strokeWidth: edge.selected ? 4 : 1 + 2 * (rate / busiest),
        ...(edge.selected
          ? { stroke: 'var(--primary)' }
          : failing && rate > 0
            ? { stroke: 'var(--destructive)' }
            : {}),
        ...(rate === 0 ? { opacity: 0.4 } : {}),
      },
    };
  });
}
