import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ArticleSummary } from '@backendmasters/shared';
import { SectionHeading } from '@/components/catalog/section-heading';
import { ArticleGrid } from '@/features/articles/components/article-grid';
import { ArticlesUnavailable } from '@/features/articles/components/articles-unavailable';
import {
  getFeaturedArticles,
  getLatestArticles,
  getPopularArticles,
} from '@/features/articles/queries';
import { getCategory } from '@/features/catalog/categories';
import { cn } from '@/lib/utils';
import { arrangeArticles } from './arrange-articles';

const COMING_UP = [
  { topic: 'Load balancing', category: 'hld' },
  { topic: 'URL shortener', category: 'system-design' },
  { topic: 'Sliding Window', category: 'dsa' },
  { topic: 'SOLID principles', category: 'lld' },
  { topic: 'Lambda', category: 'aws' },
  { topic: 'Distributed tracing', category: 'observability' },
] as const;

/** Titles only, so it reads as a list next to the cards. */
function PopularList({ articles }: { articles: readonly ArticleSummary[] }) {
  return (
    <div>
      <h3 className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
        Popular with readers
      </h3>
      <ul className="mt-2 divide-y">
        {articles.map(({ id, slug, title, categoryName, readingTimeMinutes }) => (
          <li key={id}>
            <Link href={`/articles/${slug}`} className="group/row block py-4">
              <span className="block leading-snug font-medium group-hover/row:text-primary">
                {title}
              </span>
              <span className="mt-1.5 block font-mono text-xs text-muted-foreground">
                {categoryName} · {readingTimeMinutes} min read
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function ArticlesSection() {
  const [allFeatured, latest, mostRead] = await Promise.all([
    getFeaturedArticles(),
    getLatestArticles(),
    getPopularArticles(),
  ]);

  if (allFeatured === null || latest === null) {
    return (
      <div className="border-y bg-card/50">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <ArticlesUnavailable />
        </div>
      </div>
    );
  }

  if (allFeatured.length === 0 && latest.length === 0) return <NoArticlesYet />;

  const { featured, popular, recent } = arrangeArticles({
    featured: allFeatured,
    popular: mostRead,
    recent: latest,
  });
  const both = featured.length > 0 && popular.length > 0;

  return (
    <>
      {(featured.length > 0 || popular.length > 0) && (
        <section aria-labelledby="featured" className="border-t px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <SectionHeading id="featured" eyebrow="Tutorials" title="Start with these." />
            <div className={cn('mt-10', both && 'grid gap-12 lg:grid-cols-[2fr_1fr] lg:gap-10')}>
              {featured.length > 0 && <ArticleGrid articles={featured} columns={both ? 2 : 3} />}
              {popular.length > 0 && <PopularList articles={popular} />}
            </div>
          </div>
        </section>
      )}
      {recent.length > 0 && (
        <section aria-labelledby="latest" className="border-t px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <SectionHeading id="latest" eyebrow="Latest" title="Recently published." />
            <Link
              href="/articles"
              className="mt-4 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              View all articles
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
            <div className="mt-10">
              <ArticleGrid articles={recent} />
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** Shown until the first article is published. */
function NoArticlesYet() {
  return (
    <section aria-labelledby="writing" className="border-y bg-card/50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <SectionHeading
          id="writing"
          eyebrow="Articles"
          title="The first articles are being written."
          description="Nothing is published yet. These topics are on the list, and each track shows everything that's planned."
        />
        <ul className="divide-y border-y">
          {COMING_UP.map(({ topic, category: slug }) => {
            const category = getCategory(slug);
            return (
              <li key={topic}>
                <Link
                  href={category.href}
                  className="group/row flex items-center justify-between gap-4 py-3.5"
                >
                  <span className="transition-colors duration-(--motion-fast) group-hover/row:text-primary">
                    {topic}
                  </span>
                  <span className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                    {category.name}
                    <ArrowRight
                      aria-hidden
                      className="size-3.5 transition-transform duration-(--motion-base) ease-(--ease-out) group-hover/row:translate-x-1"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
