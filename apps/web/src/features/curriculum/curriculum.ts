import GithubSlugger from 'github-slugger';
import type { CurriculumModuleSummary } from '@backendmasters/shared';

/** Module pages that can be opened. One with no lessons yet is listed, but not linked. */
export function isReady(module: Pick<CurriculumModuleSummary, 'lessons'>): boolean {
  return module.lessons.length > 0;
}

export function moduleHref(slug: string): `/curriculum/${string}` {
  return `/curriculum/${slug}`;
}

/**
 * Links to each topic's section in its article. The anchors come from the same slugger
 * rehype-slug uses, so repeated headings get the same -1, -2 suffixes.
 */
export function topicLinks(articleSlug: string, topics: readonly string[]) {
  const slugger = new GithubSlugger();
  return topics.map((title) => ({
    title,
    href: `/articles/${articleSlug}#${slugger.slug(title)}`,
  }));
}

/** "3 lessons · 21 topics · about 112 min". */
export function moduleStats({
  lessons,
  topicCount,
  minutes,
}: Pick<CurriculumModuleSummary, 'lessons' | 'topicCount' | 'minutes'>): string {
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return [count(lessons.length, 'lesson'), count(topicCount, 'topic'), `about ${minutes} min`].join(
    ' · ',
  );
}
