import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ComponentType } from 'react';
import { PageHeader } from '@/components/catalog/page-header';
import {
  ApiIllustration,
  CATEGORY_ILLUSTRATIONS,
  DatabaseIllustration,
  KafkaIllustration,
} from '@/components/illustrations';
import { FollowButton, RoadmapProgress } from '@/features/roadmaps/components/roadmap-progress';
import { StepCheck } from '@/features/roadmaps/components/step-check';
import { getPublished } from '@/features/roadmaps/queries';
import { resourcesFor, type Published } from '@/features/roadmaps/resources';
import {
  getRoadmap,
  milestoneId,
  roadmapHref,
  ROADMAPS,
  roadmapSteps,
  type Milestone,
} from '@/features/roadmaps/roadmaps';
import { doneKey, getStep, type StepId } from '@/features/roadmaps/steps';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

/** Blocking, like article pages. See docs/ARCHITECTURE.md §6. */
export const instant = false;

const ILLUSTRATIONS: Record<string, ComponentType> = {
  'backend-engineer': ApiIllustration,
  'senior-backend-engineer': KafkaIllustration,
  'system-design': CATEGORY_ILLUSTRATIONS['system-design'],
  'cloud-engineer': CATEGORY_ILLUSTRATIONS.aws,
  'devops-engineer': CATEGORY_ILLUSTRATIONS.observability,
  'dsa-interview': CATEGORY_ILLUSTRATIONS.dsa,
};

export function generateStaticParams() {
  return ROADMAPS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/learn/[slug]'>): Promise<Metadata> {
  const roadmap = getRoadmap((await params).slug);
  if (!roadmap) return {};
  return pageMetadata({
    title: `${roadmap.name} Roadmap`,
    description: roadmap.description,
    path: roadmapHref(roadmap.slug),
  });
}

function StepRow({ id, published }: { id: StepId; published: Published }) {
  const { title, outcome, sources } = getStep(id);
  const resources = resourcesFor(sources, published);
  return (
    <li className="grid gap-x-6 gap-y-2 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5">
      <div>
        <StepCheck doneKey={doneKey(id)} title={title} describedBy={`${id}-outcome`} />
        <p id={`${id}-outcome`} className="mt-1 pl-7 text-sm text-muted-foreground">
          {outcome}
        </p>
      </div>
      {resources.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 pl-7 sm:justify-end sm:pl-0">
          {resources.map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                className="group/link inline-flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
              >
                {label}
                <span className="sr-only"> for {title}</span>
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function MilestoneSection({
  milestone,
  index,
  isLast,
  published,
}: {
  milestone: Milestone;
  index: number;
  isLast: boolean;
  published: Published;
}) {
  const id = milestoneId(index);
  return (
    <li className="relative pb-10 pl-10 last:pb-0 sm:pl-14">
      {!isLast && (
        <span aria-hidden className="absolute top-8 bottom-0 left-[0.8125rem] w-0.5 bg-border" />
      )}
      <span
        aria-hidden
        className="absolute top-0 left-0 grid size-7 place-items-center rounded-full border bg-card font-mono text-xs text-primary"
      >
        {index + 1}
      </span>
      <section aria-labelledby={id}>
        <h2 id={id} className="scroll-mt-24 text-xl font-medium tracking-tight sm:text-2xl">
          {milestone.title}
        </h2>
        <ul className="mt-4 divide-y rounded-xl border bg-card">
          {milestone.steps.map((step) => (
            <StepRow key={step} id={step} published={published} />
          ))}
        </ul>
      </section>
    </li>
  );
}

export default async function RoadmapPage({ params }: PageProps<'/learn/[slug]'>) {
  const roadmap = getRoadmap((await params).slug);
  if (!roadmap) notFound();

  const { slug, name, description, prerequisites, milestones } = roadmap;
  const published = await getPublished();
  const steps = roadmapSteps(roadmap);
  const Illustration = ILLUSTRATIONS[slug] ?? DatabaseIllustration;

  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: 'Learn', path: '/learn' },
          { name, path: roadmapHref(slug) },
        ])}
      />
      <PageHeader
        crumbs={[{ label: 'Learn', href: '/learn' }, { label: name }]}
        title={`${name} roadmap`}
        lede={description}
        illustration={<Illustration />}
      >
        <div className="flex max-w-md flex-col items-start gap-5 pt-1">
          <RoadmapProgress keys={steps.map(doneKey)} name={name} className="w-full" />
          <FollowButton slug={slug} />
        </div>
      </PageHeader>

      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16 lg:py-16">
        <aside className="space-y-8 lg:order-2">
          <section aria-labelledby="before">
            <h2 id="before" className="text-lg font-medium">
              Before you start
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {prerequisites.map(({ text, roadmap: covers }) => (
                <li key={text} className="border-l-2 pl-3">
                  {covers ? (
                    <Link
                      href={roadmapHref(covers)}
                      className="underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-primary"
                    >
                      {text}
                    </Link>
                  ) : (
                    text
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="how">
            <h2 id="how" className="text-lg font-medium">
              Ticking steps off
            </h2>
            <div className="mt-3 space-y-2 text-sm text-muted-foreground">
              <p>
                Tick a step when you can do what it says, wherever you learned it. A step without a
                link, or with only a quiz, has no lesson here yet.
              </p>
              <p>Lab steps tick themselves when you meet every goal.</p>
              <p>Your progress is kept in this browser only.</p>
            </div>
          </section>
        </aside>

        <ol className="min-w-0 lg:order-1">
          {milestones.map((milestone, index) => (
            <MilestoneSection
              key={milestone.title}
              milestone={milestone}
              index={index}
              isLast={index === milestones.length - 1}
              published={published}
            />
          ))}
        </ol>
      </div>
    </>
  );
}
