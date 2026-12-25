import { CATEGORY_SLUGS } from '@backendmasters/shared';
import { getTagUsage } from '../articles/queries';
import { getDsaTopicCounts } from '../dsa/queries';
import { getInterviewPage } from '../interview/queries';
import { questionsHref, type Published } from './resources';
import { STEPS, type Source, type Step } from './steps';

const SOURCES: readonly Source[] = Object.values<Step>(STEPS).flatMap(({ sources }) => sources);

/** Everything roadmaps can link to. Each query is cached, and leaves its links out if it fails. */
export async function getPublished(): Promise<Published> {
  const questions = new Map<string, Extract<Source, { type: 'questions' }>>();
  for (const source of SOURCES) {
    if (source.type === 'questions') questions.set(questionsHref(source), source);
  }

  const [usage, topics, totals] = await Promise.all([
    Promise.all(CATEGORY_SLUGS.map(getTagUsage)),
    getDsaTopicCounts(),
    Promise.all(
      [...questions].map(async ([href, { level, technology }]) => {
        const page = await getInterviewPage({ page: 1, level, technology });
        return [href, page?.pagination.total ?? 0] as const;
      }),
    ),
  ]);

  // An article is in one track, so adding up the tracks never counts it twice.
  const articles: Record<string, number> = {};
  for (const [tag, count] of usage.flatMap(Object.entries<number>))
    articles[tag] = (articles[tag] ?? 0) + count;

  return {
    articles,
    problems: Object.fromEntries(topics.map(({ topic, count }) => [topic, count])),
    questions: Object.fromEntries(totals),
  };
}
