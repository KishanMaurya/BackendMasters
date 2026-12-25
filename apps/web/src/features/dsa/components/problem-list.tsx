import Link from 'next/link';
import { DSA_TOPICS, type DsaProblemSummary } from '@backendmasters/shared';
import { DifficultyBadge } from '@/components/catalog/difficulty-badge';

export function topicName(slug: string): string {
  return DSA_TOPICS.find((topic) => topic.slug === slug)?.name ?? slug;
}

export function ProblemList({ problems }: { problems: readonly DsaProblemSummary[] }) {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {problems.map((problem) => (
        <li key={problem.id}>
          <Link
            href={`/dsa/${problem.slug}`}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4 transition-colors duration-(--motion-fast) hover:bg-muted/50"
          >
            <span className="min-w-0">
              <span className="block font-medium">{problem.title}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {topicName(problem.topic)}
              </span>
            </span>
            <DifficultyBadge difficulty={problem.difficulty} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
