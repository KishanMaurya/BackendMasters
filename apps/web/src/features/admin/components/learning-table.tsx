import Link from 'next/link';
import type { ReactNode } from 'react';
import { StateBadge } from './state-badge';

export interface LearningRow {
  id: string;
  title: string;
  detail: string;
  /** Difficulty for problems, level for questions. */
  badge: ReactNode;
  status: 'draft' | 'published';
}

export function LearningTable({
  rows,
  basePath,
  badgeHeading,
}: {
  rows: LearningRow[];
  basePath: string;
  badgeHeading: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[32rem] text-sm">
        <thead>
          <tr className="border-b text-left font-mono text-xs text-muted-foreground">
            <th scope="col" className="px-4 py-3 font-normal">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-normal">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-normal">
              {badgeHeading}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="px-4 py-3">
                <Link href={`${basePath}/${row.id}`} className="font-medium hover:text-primary">
                  {row.title}
                </Link>
                <span className="block font-mono text-xs text-muted-foreground">{row.detail}</span>
              </td>
              <td className="px-4 py-3">
                <StateBadge state={row.status} />
              </td>
              <td className="px-4 py-3">{row.badge}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
