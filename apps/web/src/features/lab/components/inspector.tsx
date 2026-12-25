'use client';

import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { COMPONENTS, isManaged, isQueue } from '../catalog';
import { connectionProblem, LIMITS, nodeNames, type Design, type DesignNode } from '../design';
import type { Fault, NodeReport } from '../simulate';
import { describeReport } from './lab-node';

const field = 'h-9 w-full rounded-lg border bg-background px-2 text-sm';
const label = 'font-mono text-xs text-muted-foreground';

function Stepper({
  name,
  value,
  max,
  onChange,
  hint,
}: {
  name: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm">
          {name}
        </label>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Fewer: ${name}`}
            disabled={value <= 1}
            onClick={() => onChange(value - 1)}
            className={buttonVariants({ variant: 'outline', size: 'icon' })}
          >
            <Minus />
          </button>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            value={value}
            onChange={(event) => {
              const next = Math.round(event.target.valueAsNumber);
              if (Number.isFinite(next)) onChange(Math.min(max, Math.max(1, next)));
            }}
            className="h-8 w-14 rounded-lg border bg-background text-center font-mono text-sm"
          />
          <button
            type="button"
            aria-label={`More: ${name}`}
            disabled={value >= max}
            onClick={() => onChange(value + 1)}
            className={buttonVariants({ variant: 'outline', size: 'icon' })}
          >
            <Plus />
          </button>
        </div>
      </div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2 border-t pt-4">
      <h4 className={label}>{title}</h4>
      {children}
    </div>
  );
}

export interface InspectorActions {
  select: (id: string | null) => void;
  change: (id: string, settings: Partial<DesignNode>) => void;
  setFault: (id: string, fault: Fault | null) => void;
  connect: (source: string, target: string) => void;
  disconnect: (source: string, target: string) => void;
  remove: (id: string) => void;
}

/** Everything the canvas does with a mouse can also be done here, by keyboard or touch. */
export function Inspector({
  design,
  selected,
  report,
  fault,
  actions,
}: {
  design: Design;
  selected: DesignNode | undefined;
  report: NodeReport | undefined;
  fault: Fault | undefined;
  actions: InspectorActions;
}) {
  const names = nodeNames(design.nodes);
  const pickerId = useId();
  const hitRateId = useId();

  return (
    <section aria-label="Selected component" className="space-y-4 rounded-xl border bg-card p-4">
      <div className="space-y-1.5">
        <label htmlFor={pickerId} className={label}>
          Component
        </label>
        <select
          id={pickerId}
          value={selected?.id ?? ''}
          onChange={(event) => actions.select(event.target.value || null)}
          className={field}
        >
          <option value="">Choose one, or select it on the canvas</option>
          {design.nodes.map(({ id }) => (
            <option key={id} value={id}>
              {names.get(id)}
            </option>
          ))}
        </select>
      </div>

      {selected ? (
        <Details
          key={selected.id}
          design={design}
          node={selected}
          names={names}
          report={report}
          fault={fault}
          actions={actions}
          hitRateId={hitRateId}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Select a component to resize it, connect it, or take it down. To connect two on the
          canvas, drag from the dot on the right of one to the dot on the left of another.
        </p>
      )}
    </section>
  );
}

function Details({
  design,
  node,
  names,
  report,
  fault,
  actions,
  hitRateId,
}: {
  design: Design;
  node: DesignNode;
  names: Map<string, string>;
  report: NodeReport | undefined;
  fault: Fault | undefined;
  actions: InspectorActions;
  hitRateId: string;
}) {
  const info = COMPONENTS[node.kind];
  const managed = isManaged(node.kind);
  const outgoing = design.edges.filter(({ source }) => source === node.id);
  const incoming = design.edges.filter(({ target }) => target === node.id);
  const reachable = design.nodes.filter(
    ({ id }) => connectionProblem(design, node.id, id) === null,
  );
  const hasQueue = outgoing.some(({ target }) =>
    design.nodes.some(({ id, kind }) => id === target && isQueue(kind)),
  );

  return (
    <>
      <div className="space-y-2">
        <p className="text-sm">{info.summary}</p>
        {node.kind !== 'client' && (
          <p className="font-mono text-xs">
            {describeReport(report, managed)}
            {!managed && (
              <span className="text-muted-foreground"> · one handles {info.capacityLabel}</span>
            )}
          </p>
        )}
      </div>

      {!managed && (
        <Section title="Scale">
          <Stepper
            name={node.kind === 'database' ? 'Primary and replicas' : 'Instances'}
            value={node.instances}
            max={LIMITS.instances}
            onChange={(instances) => actions.change(node.id, { instances })}
          />
          {node.kind === 'database' && (
            <Stepper
              name="Shards"
              value={node.shards}
              max={LIMITS.shards}
              onChange={(shards) => actions.change(node.id, { shards })}
              hint="Each shard runs its own primary and replicas."
            />
          )}
          {node.kind === 'cache' && (
            <div>
              <label htmlFor={hitRateId} className="flex justify-between text-sm">
                Hit rate <span className="font-mono">{node.hitRate}%</span>
              </label>
              <input
                id={hitRateId}
                type="range"
                min={0}
                max={LIMITS.hitRate}
                value={node.hitRate}
                onChange={(event) =>
                  actions.change(node.id, { hitRate: event.target.valueAsNumber })
                }
                className="mt-2 w-full accent-primary"
              />
            </div>
          )}
          {node.kind === 'service' && hasQueue && (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={node.queueWrites}
                onChange={(event) => actions.change(node.id, { queueWrites: event.target.checked })}
                className="mt-0.5 size-4 accent-primary"
              />
              <span>
                Queue writes instead of saving them first
                <span className="block text-xs text-muted-foreground">
                  Answers sooner. A worker saves them later.
                </span>
              </span>
            </label>
          )}
          <p className="text-xs text-muted-foreground">{info.scaling}</p>
        </Section>
      )}

      {node.kind !== 'client' && (
        <Section title="Break it">
          <div className="flex flex-wrap gap-2">
            {fault ? (
              <button
                type="button"
                onClick={() => actions.setFault(node.id, null)}
                className={buttonVariants({ variant: 'secondary' })}
              >
                Bring it back
              </button>
            ) : (
              <>
                {!managed && node.instances > 1 && (
                  <button
                    type="button"
                    onClick={() => actions.setFault(node.id, 'one')}
                    className={buttonVariants({ variant: 'outline' })}
                  >
                    Take one down
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => actions.setFault(node.id, 'all')}
                  className={buttonVariants({ variant: 'destructive' })}
                >
                  {!managed && node.instances > 1 ? 'Take them all down' : 'Take it down'}
                </button>
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{info.whenItFails}</p>
        </Section>
      )}

      <Section title="Connections">
        {incoming.length + outgoing.length > 0 && (
          <ul className="space-y-1 text-sm">
            {[...incoming, ...outgoing].map(({ source, target }) => {
              const from = source === node.id;
              const other = names.get(from ? target : source);
              return (
                <li key={`${source}-${target}`} className="flex items-center justify-between gap-2">
                  <span>
                    <span className="text-muted-foreground">{from ? 'Calls' : 'Called by'}</span>{' '}
                    {other}
                  </span>
                  <button
                    type="button"
                    aria-label={`Disconnect ${names.get(source)} from ${names.get(target)}`}
                    onClick={() => actions.disconnect(source, target)}
                    className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                  >
                    <X />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {reachable.length > 0 && (
          <select
            aria-label={`Connect ${names.get(node.id)} to`}
            value=""
            onChange={(event) => actions.connect(node.id, event.target.value)}
            className={field}
          >
            <option value="">Connect to…</option>
            {reachable.map(({ id }) => (
              <option key={id} value={id}>
                {names.get(id)}
              </option>
            ))}
          </select>
        )}
        {incoming.length + outgoing.length + reachable.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Nothing here to connect it to yet. Add another component first.
          </p>
        )}
      </Section>

      {node.kind !== 'client' && (
        <button
          type="button"
          onClick={() => actions.remove(node.id)}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <Trash2 />
          Remove from design
        </button>
      )}
    </>
  );
}
