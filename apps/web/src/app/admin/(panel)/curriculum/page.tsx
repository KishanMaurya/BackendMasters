import type { Metadata } from 'next';
import Link from 'next/link';
import { moduleLabel, type AdminCurriculumModule } from '@backendmasters/shared';
import { buttonVariants } from '@/components/ui/button-variants';
import { loadAdmin } from '@/features/admin/api';
import { LearningTable } from '@/features/admin/components/learning-table';

export const metadata: Metadata = { title: 'Curriculum' };

export const instant = false;

function lessonSummary(module: AdminCurriculumModule): string {
  const live = module.lessons.filter((lesson) => lesson.state === 'published').length;
  if (module.lessons.length === 0) return 'No lessons: coming soon';
  const count = `${module.lessons.length} lesson${module.lessons.length === 1 ? '' : 's'}`;
  return live === module.lessons.length ? count : `${count}, ${live} published`;
}

export default async function AdminCurriculumPage() {
  const modules = await loadAdmin<AdminCurriculumModule[]>('/admin/curriculum/modules');

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Curriculum</h1>
        <Link href="/admin/curriculum/new" className={buttonVariants({ size: 'lg' })}>
          New module
        </Link>
      </header>
      {modules.length > 0 ? (
        <LearningTable
          badgeHeading="Number"
          basePath="/admin/curriculum"
          rows={modules.map((module) => ({
            id: module.id,
            title: module.title,
            detail: lessonSummary(module),
            badge: (
              <span className="font-mono text-xs text-muted-foreground">
                {moduleLabel(module.number)}
              </span>
            ),
            status: module.status,
          }))}
        />
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          No modules yet. A module is a numbered set of articles, taught in order.
        </p>
      )}
    </div>
  );
}
