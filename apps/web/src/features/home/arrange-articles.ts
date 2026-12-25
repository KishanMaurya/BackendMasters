import type { ArticleSummary } from '@backendmasters/shared';

export const HOME_LIMITS = { featured: 6, recent: 3, popular: 4 } as const;
/** One popular article looks like a mistake rather than a list. */
const FEWEST_POPULAR = 2;

export interface HomeArticles {
  featured: ArticleSummary[];
  popular: ArticleSummary[];
  recent: ArticleSummary[];
}

/** Decides where each article goes, so none appears twice on the page. */
export function arrangeArticles({ featured, popular, recent }: HomeArticles): HomeArticles {
  const used = new Set(featured.map(({ id }) => id));
  const take = (articles: ArticleSummary[], limit: number) => {
    const taken = articles.filter(({ id }) => !used.has(id)).slice(0, limit);
    for (const { id } of taken) used.add(id);
    return taken;
  };
  // The newest come first, so "Recently published" never leaves one out for being popular.
  const newest = take(recent, HOME_LIMITS.recent);
  const read = take(popular, HOME_LIMITS.popular);
  return { featured, recent: newest, popular: read.length < FEWEST_POPULAR ? [] : read };
}
