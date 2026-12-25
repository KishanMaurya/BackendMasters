import { CircleAlert, CircleCheck, CircleX, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatPercent, formatRate } from '../format';
import { HEALTHY, type Finding, type GoalResult } from '../insights';

const TONES: Record<Finding['tone'], { icon: LucideIcon; className: string; label: string }> = {
  bad: { icon: CircleX, className: 'text-destructive', label: 'Problem' },
  warn: { icon: CircleAlert, className: 'text-chart-3', label: 'Watch out' },
  good: { icon: CircleCheck, className: 'text-primary', label: 'Good' },
};

export function Stats({
  success,
  latencyMs,
  limit,
  instances,
}: {
  success: number;
  latencyMs: number;
  /** Null when nothing in the design has a limit. */
  limit: number | null;
  instances: number;
}) {
  const stats = [
    {
      label: 'Requests answered',
      value: formatPercent(success),
      alarming: success < HEALTHY,
    },
    { label: 'Average time', value: success > 0 ? `${Math.round(latencyMs)} ms` : '–' },
    {
      label: 'Starts failing at',
      value: limit === null ? 'No limit' : limit === 0 ? 'Any traffic' : `${formatRate(limit)}/s`,
    },
    { label: 'Instances', value: String(instances) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
      {stats.map(({ label, value, alarming }) => (
        <div key={label} className="bg-card p-4">
          <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              'mt-1 font-heading text-2xl font-semibold tabular-nums',
              alarming && 'text-destructive',
            )}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Findings({
  findings,
  onSelect,
}: {
  findings: readonly Finding[];
  onSelect: (id: string) => void;
}) {
  return (
    <section aria-labelledby="lab-findings" className="rounded-xl border bg-card p-4">
      <h3 id="lab-findings" className="font-heading text-lg font-medium">
        What&apos;s happening
      </h3>
      <ul aria-live="polite" className="mt-3 space-y-4">
        {findings.map(({ tone, title, advice, nodeId }) => {
          const { icon: Icon, className, label } = TONES[tone];
          return (
            <li key={`${nodeId}-${title}`} className="flex gap-3">
              <Icon aria-label={label} className={cn('mt-0.5 size-4 shrink-0', className)} />
              <div className="text-sm">
                {nodeId ? (
                  <button
                    type="button"
                    onClick={() => onSelect(nodeId)}
                    className="text-left font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
                  >
                    {title}
                  </button>
                ) : (
                  <p className="font-medium">{title}</p>
                )}
                <p className="mt-0.5 text-muted-foreground">{advice}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function GoalList({ results }: { results: readonly GoalResult[] }) {
  return (
    <ul className="space-y-2">
      {results.map(({ label, met, detail }) => (
        <li key={label} className="flex items-start gap-3 text-sm">
          {met ? (
            <CircleCheck aria-label="Met" className="mt-0.5 size-4 shrink-0 text-primary" />
          ) : (
            <CircleX
              aria-label="Not met"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
          )}
          <span>
            {label}
            <span className="block font-mono text-xs text-muted-foreground">{detail}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
