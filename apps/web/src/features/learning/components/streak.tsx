import { cn } from '@/lib/utils';
import type { ActivityDay, Streak } from '../activity';

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

function advice({ current, today }: Streak): string {
  if (today) return 'Today counts. Come back tomorrow to add another.';
  if (current > 0) return 'Finish something today to keep it going.';
  return 'Finish an article, a problem, a quiz or a roadmap step to start one.';
}

export function StreakCard({ streak, days }: { streak: Streak; days: readonly ActivityDay[] }) {
  return (
    <section aria-labelledby="streak" className="rounded-xl border bg-card p-5 sm:p-6">
      <h2 id="streak" className="font-mono text-xs text-muted-foreground">
        Streak
      </h2>
      <p className="mt-2 font-heading text-3xl font-semibold tracking-tight">
        {plural(streak.current, 'day')}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{advice(streak)}</p>
      <ol aria-label="The last two weeks" className="mt-5 grid grid-cols-7 gap-1.5">
        {days.map(({ day, label, initial, count }) => (
          <li
            key={day}
            title={`${label}: ${count} finished`}
            className={cn(
              'grid h-8 place-items-center rounded-md border font-mono text-xs text-muted-foreground',
              count > 0 && 'border-transparent bg-primary text-primary-foreground',
            )}
          >
            <span aria-hidden>{initial}</span>
            <span className="sr-only">
              {label}: {count} finished
            </span>
          </li>
        ))}
      </ol>
      {streak.longest > streak.current && (
        <p className="mt-4 font-mono text-xs text-muted-foreground">
          Longest: {plural(streak.longest, 'day')}
        </p>
      )}
    </section>
  );
}
