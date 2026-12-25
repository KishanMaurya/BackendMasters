import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SectionHeading } from '@/components/catalog/section-heading';
import { ProblemList } from '@/features/dsa/components/problem-list';
import { getDsaPage } from '@/features/dsa/queries';
import { bankFor } from '@/features/practice/bank';
import { getTopic, topicHref } from '@/features/practice/topics';
import { getRoadmap, roadmapHref, roadmapSteps } from '@/features/roadmaps/roadmaps';
import { LinkRows, type LinkRow } from './link-rows';

const PROBLEMS_SHOWN = 4;

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
    >
      {children}
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}

function roadmapRow(slug: string): LinkRow[] {
  const roadmap = getRoadmap(slug);
  if (!roadmap) return [];
  const { name, milestones } = roadmap;
  return [
    {
      href: roadmapHref(slug),
      title: `${name} roadmap`,
      detail: `${roadmapSteps(roadmap).length} steps in ${milestones.length} milestones`,
    },
  ];
}

async function Dsa() {
  const problems = (await getDsaPage({ page: 1 }))?.items.slice(0, PROBLEMS_SHOWN) ?? [];
  return (
    <section aria-labelledby="dsa" className="space-y-6">
      <SectionHeading
        id="dsa"
        eyebrow="DSA practice"
        title="Spot the pattern first."
        description="Solve it the obvious way, then the fast way, with code you can run on the page."
      />
      {/* Without problems, the roadmap still gives an order to learn the patterns in. */}
      {problems.length > 0 ? (
        <ProblemList problems={problems} />
      ) : (
        <LinkRows rows={roadmapRow('dsa-interview')} />
      )}
      <MoreLink href="/dsa">All DSA problems</MoreLink>
    </section>
  );
}

function Cloud() {
  const rows: LinkRow[] = [
    ...roadmapRow('cloud-engineer'),
    {
      href: topicHref('aws'),
      title: 'AWS quiz and flashcards',
      detail: `${bankFor('aws').length} questions. ${getTopic('aws')?.covers ?? ''}`,
    },
    {
      href: '/interview-questions?technology=AWS',
      title: 'AWS interview questions',
      detail: 'Answer in your own words, then compare',
    },
  ];
  return (
    <section aria-labelledby="cloud" className="space-y-6">
      <SectionHeading
        id="cloud"
        eyebrow="AWS and cloud"
        title="Know what each service is for."
        description="Which AWS service fits which problem, and where the limits and costs catch teams out."
      />
      <LinkRows rows={rows} />
      <MoreLink href="/aws">Explore AWS and cloud</MoreLink>
    </section>
  );
}

export function PracticeSection() {
  return (
    <div className="border-y bg-card/50">
      <div className="mx-auto grid w-full max-w-7xl gap-16 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2">
        <Dsa />
        <Cloud />
      </div>
    </div>
  );
}
