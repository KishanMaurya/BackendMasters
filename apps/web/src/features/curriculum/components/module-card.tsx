import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { moduleLabel, type CurriculumModuleSummary } from '@backendmasters/shared';
import { CATEGORY_ILLUSTRATIONS } from '@/components/illustrations';
import { LessonsProgress } from '@/features/progress/components/track-progress';
import { cn } from '@/lib/utils';
import { isReady, moduleHref, moduleStats } from '../curriculum';

/** A module on the curriculum page. One with no lessons yet is listed, not linked. */
export function ModuleCard({ module }: { module: CurriculumModuleSummary }) {
  const Illustration = CATEGORY_ILLUSTRATIONS[module.categorySlug];
  const ready = isReady(module);

  const body = (
    <>
      <div
        className={cn(
          'flex h-40 items-center justify-center border-b bg-background/40 px-6 py-3',
          // Only the decorative illustration fades, so the text keeps its contrast.
          !ready && 'border-dashed opacity-40 grayscale',
        )}
      >
        <Illustration className="h-full w-auto" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
        <p className="font-mono text-xs text-muted-foreground">{moduleLabel(module.number)}</p>
        <h2 className="text-xl font-medium tracking-tight">{module.title}</h2>
        <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{module.description}</p>
        <div className="flex items-center justify-between pt-3 font-mono text-xs text-muted-foreground">
          {ready ? moduleStats(module) : 'Coming soon'}
          {ready && (
            <ArrowRight
              aria-hidden
              className="size-4 transition-[transform,color] duration-(--motion-base) ease-(--ease-out) group-hover:translate-x-1 group-hover:text-primary"
            />
          )}
        </div>
        {ready && (
          <LessonsProgress
            slugs={module.lessons.map((lesson) => lesson.slug)}
            label={`Your progress in ${module.title}`}
          />
        )}
      </div>
    </>
  );

  const frame = 'relative flex h-full flex-col overflow-hidden rounded-xl border bg-card';
  if (!ready) {
    return <div className={cn(frame, 'border-dashed bg-transparent')}>{body}</div>;
  }
  return (
    <Link
      href={moduleHref(module.slug)}
      className={`group bm-reveal ${frame} transition-[transform,box-shadow] duration-(--motion-base) ease-(--ease-out) hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/10`}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 z-10 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-(--motion-slow) ease-(--ease-out) group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
      {body}
    </Link>
  );
}
