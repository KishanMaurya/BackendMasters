import { trackTotal } from '@/components/catalog/category-card';
import { PageHeader } from '@/components/catalog/page-header';
import { getTrackCounts, type TrackCounts } from '@/features/articles/queries';
import { CATEGORIES } from '@/features/catalog/categories';
import { getCurriculum } from '@/features/curriculum/queries';
import { CHALLENGES } from '@/features/lab/challenges';
import { MyLearning } from '@/features/learning/components/my-learning';
import { exerciseKey, labKey } from '@/features/learning/library';
import type { Outline } from '@/features/learning/overview';
import { EXERCISES } from '@/features/playground/content';
import { getPublished } from '@/features/roadmaps/queries';
import { resourcesFor } from '@/features/roadmaps/resources';
import { ROADMAPS, roadmapSteps } from '@/features/roadmaps/roadmaps';
import { doneKey, getStep } from '@/features/roadmaps/steps';
import { pageMetadata } from '@/features/seo/metadata';

const TITLE = 'My learning';

/** Empty for everyone until they've started, so there's nothing here for a search engine. */
export const metadata = pageMetadata({
  title: TITLE,
  description: 'Your progress, streak, roadmaps and saved items on BackendMasters.',
  path: '/my-learning',
  noindex: true,
});

async function getOutline(): Promise<Outline> {
  const [counts, modules, published] = await Promise.all([
    getTrackCounts(),
    getCurriculum(),
    getPublished(),
  ]);
  const tracks = Object.values(counts);
  const sum = (key: keyof TrackCounts) => tracks.reduce((total, track) => total + track[key], 0);

  return {
    totals:
      tracks.length > 0
        ? {
            article: sum('articleCount'),
            problem: sum('problemCount'),
            question: sum('questionCount'),
          }
        : null,
    tracks: CATEGORIES.map(({ slug, name, href }) => ({
      slug,
      name,
      href,
      total: trackTotal(counts[slug]),
    })),
    roadmaps: ROADMAPS.map((roadmap) => ({
      slug: roadmap.slug,
      name: roadmap.name,
      steps: roadmapSteps(roadmap).map((id) => {
        const { title, sources } = getStep(id);
        const [resource] = resourcesFor(sources, published);
        return { key: doneKey(id), title, href: resource?.href ?? null };
      }),
    })),
    modules: (modules ?? []).map(({ slug, title, lessons }) => ({ slug, title, lessons })),
    practiceKeys: [
      ...CHALLENGES.filter(({ goals }) => goals !== null).map(({ id }) => labKey(id)),
      ...EXERCISES.map(({ id }) => exerciseKey(id)),
    ],
  };
}

export default async function MyLearningPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ label: TITLE }]}
        title={TITLE}
        lede="What to do next, and what you've done so far. It's kept in this browser, so it won't follow you to another device."
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <MyLearning outline={await getOutline()} />
      </div>
    </>
  );
}
