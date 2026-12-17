import { cn } from '@/lib/utils';

/** "3 of 12 done", with a thin bar. */
export function ProgressMeter({
  done,
  total,
  label = 'Your progress',
  className,
}: {
  done: number;
  total: number;
  label?: string;
  className?: string;
}) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex justify-between font-mono text-xs text-muted-foreground">
        <span>
          {done} of {total} done
        </span>
        <span aria-hidden>{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${done} of ${total} done`}
        className="h-1 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
