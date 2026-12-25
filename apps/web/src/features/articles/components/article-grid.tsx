import type { ArticleSummary } from '@backendmasters/shared';
import { cn } from '@/lib/utils';
import { ArticleCard } from './article-card';

export function ArticleGrid({
  articles,
  columns = 3,
}: {
  articles: readonly ArticleSummary[];
  /** On wide screens. */
  columns?: 2 | 3;
}) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2', columns === 3 && 'lg:grid-cols-3')}>
      {articles.map((article) => (
        <ArticleCard key={article.id} article={article} />
      ))}
    </div>
  );
}
