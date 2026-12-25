import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { SectionHeading } from '@/components/catalog/section-heading';
import { RoadmapCard } from '@/features/roadmaps/components/roadmap-card';
import { ROADMAPS, roadmapHref } from '@/features/roadmaps/roadmaps';
import { HOME_ROADMAPS, OTHER_ROADMAPS } from './picks';
import { WelcomeBack } from './welcome-back';

const NAMES = ROADMAPS.map(({ slug, name }) => ({ slug, name, href: roadmapHref(slug) }));

export function RoadmapsSection() {
  return (
    <section
      aria-labelledby="roadmaps"
      className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-end">
        <SectionHeading
          id="roadmaps"
          eyebrow="Learning roadmaps"
          title="Know what to learn next."
          description="Pick where you want to end up. Each roadmap puts the steps in order and keeps track of the ones you’ve done."
        />
        <WelcomeBack roadmaps={NAMES} />
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {HOME_ROADMAPS.map((roadmap) => (
          <RoadmapCard key={roadmap.slug} roadmap={roadmap} />
        ))}
      </div>
      <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <span className="text-muted-foreground">Other roadmaps</span>
        {OTHER_ROADMAPS.map(({ slug, name }) => (
          <Link
            key={slug}
            href={roadmapHref(slug)}
            className="underline decoration-border underline-offset-4 hover:decoration-primary"
          >
            {name}
          </Link>
        ))}
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 text-primary hover:underline sm:ml-auto"
        >
          All learning paths
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </p>
    </section>
  );
}
