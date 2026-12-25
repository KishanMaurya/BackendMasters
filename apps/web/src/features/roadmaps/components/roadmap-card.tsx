import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { roadmapHref, roadmapSteps, type Roadmap } from '../roadmaps';
import { doneKey } from '../steps';
import { RoadmapProgress } from './roadmap-progress';

export function RoadmapCard({ roadmap }: { roadmap: Roadmap }) {
  const { slug, name, audience, milestones } = roadmap;
  const steps = roadmapSteps(roadmap);
  return (
    <Link
      href={roadmapHref(slug)}
      className="group bm-reveal flex h-full flex-col gap-5 rounded-xl border bg-card p-5 transition-colors duration-(--motion-base) hover:border-primary sm:p-6"
    >
      <div className="space-y-1.5">
        <h3 className="flex items-center justify-between gap-4 text-xl font-medium tracking-tight">
          {name}
          <ArrowRight
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground transition-[transform,color] duration-(--motion-base) ease-(--ease-out) group-hover:translate-x-1 group-hover:text-primary"
          />
        </h3>
        <p className="text-sm text-muted-foreground">{audience}</p>
      </div>
      <ol className="flex-1 space-y-1.5 text-sm">
        {milestones.map(({ title }, index) => (
          <li key={title} className="flex gap-3">
            <span aria-hidden className="w-3 font-mono text-xs leading-5 text-primary">
              {index + 1}
            </span>
            {title}
          </li>
        ))}
      </ol>
      <div className="space-y-3">
        <p className="font-mono text-xs text-muted-foreground">{steps.length} steps</p>
        <RoadmapProgress keys={steps.map(doneKey)} name={name} hideWhenEmpty />
      </div>
    </Link>
  );
}
