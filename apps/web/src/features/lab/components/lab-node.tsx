'use client';

import { Handle, Position, type NodeProps } from '@xyflow/react';
import { createContext, useContext } from 'react';
import { cn } from '@/lib/utils';
import { COMPONENTS, isManaged } from '../catalog';
import { formatPercent, formatRate } from '../format';
import type { NodeReport, NodeStatus } from '../simulate';
import { COMPONENT_ICONS } from './component-icon';
import type { LabNode } from './flow-model';

export interface LabView {
  reports: ReadonlyMap<string, NodeReport>;
  names: ReadonlyMap<string, string>;
  /** Components with one instance taken down. */
  weakened: ReadonlySet<string>;
}

export const LabViewContext = createContext<LabView>({
  reports: new Map(),
  names: new Map(),
  weakened: new Set(),
});

const METER: Record<NodeStatus, string> = {
  idle: 'bg-muted-foreground',
  ok: 'bg-primary',
  busy: 'bg-chart-3',
  overloaded: 'bg-destructive',
  down: 'bg-destructive',
};

/** The state in words, so it never depends on colour alone. */
export function describeReport(report: NodeReport | undefined, managed: boolean): string {
  if (!report || report.status === 'idle') return 'No traffic';
  if (report.status === 'down') return 'Down';
  if (managed) return `${formatRate(report.rps)}/s`;
  return `${formatPercent(report.load)} · ${formatRate(report.rps)}/s`;
}

const TARGET_SIDES = [
  ['left', Position.Left],
  ['top', Position.Top],
  ['bottom', Position.Bottom],
] as const;
const SOURCE_SIDES = [
  ['right', Position.Right],
  ['top', Position.Top],
  ['bottom', Position.Bottom],
] as const;

export function LabNodeView({ id, data, selected }: NodeProps<LabNode>) {
  const { reports, names, weakened } = useContext(LabViewContext);
  const { kind, instances, shards } = data.settings;
  const report = reports.get(id);
  const status = report?.status ?? 'idle';
  const managed = isManaged(kind);
  const Icon = COMPONENT_ICONS[kind];
  // Work in the background that falls behind is waiting, not failing.
  const waiting = status === 'overloaded' && !report?.waitedFor;
  const troubled = status === 'down' || (status === 'overloaded' && !waiting);
  const size = shards > 1 ? `${instances}×${shards}` : `×${instances}`;

  return (
    <div
      className={cn(
        'w-44 rounded-lg border bg-background px-3 py-2 text-foreground transition-colors duration-(--motion-fast)',
        selected
          ? 'border-primary ring-1 ring-primary'
          : troubled
            ? 'border-destructive'
            : 'border-border hover:border-foreground/30',
      )}
    >
      {/* Lines may arrive on any side, but only the left and right dots can be dragged. */}
      {kind !== 'client' &&
        TARGET_SIDES.map(([side, position]) => (
          <Handle
            key={side}
            id={side}
            type="target"
            position={position}
            isConnectable={side === 'left'}
            className={side === 'left' ? 'bm-lab-handle' : 'opacity-0'}
          />
        ))}
      <div className="flex items-center gap-2 text-xs font-medium">
        <Icon
          aria-hidden
          className={cn('size-4 shrink-0', troubled ? 'text-destructive' : 'text-primary')}
        />
        <span className="truncate">{names.get(id) ?? COMPONENTS[kind].name}</span>
        {!managed && (
          <span className="ml-auto font-mono text-[0.6875rem] text-muted-foreground">{size}</span>
        )}
      </div>
      <p className="mt-1 font-mono text-[0.6875rem] text-muted-foreground">
        {kind === 'client' ? `${formatRate(report?.rps ?? 0)}/s` : describeReport(report, managed)}
        {weakened.has(id) && status !== 'down' && ' · 1 lost'}
      </p>
      {!managed && (
        <div aria-hidden className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              'h-full origin-left transition-transform duration-(--motion-base) ease-(--ease-out)',
              waiting ? METER.busy : METER[status],
            )}
            style={{ transform: `scaleX(${Math.min(1, report?.load ?? 0)})` }}
          />
        </div>
      )}
      {COMPONENTS[kind].targets.length > 0 &&
        SOURCE_SIDES.map(([side, position]) => (
          <Handle
            key={side}
            id={side}
            type="source"
            position={position}
            isConnectable={side === 'right'}
            className={side === 'right' ? 'bm-lab-handle' : 'opacity-0'}
          />
        ))}
    </div>
  );
}
