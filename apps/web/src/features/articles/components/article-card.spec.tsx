import { renderToStaticMarkup } from 'react-dom/server';
import type { ArticleSummary } from '@backendmasters/shared';
import { contentLabel } from '@/components/catalog/category-card';
import type { TrackCounts } from '@/features/articles/queries';
import { ArticleCard, formatDate } from './article-card';

const ARTICLE: ArticleSummary = {
  id: '1',
  slug: 'load-balancing',
  title: 'How load balancers work',
  description: 'Routing requests across servers.',
  categorySlug: 'hld',
  categoryName: 'High-Level Design',
  coverImageUrl: null,
  readingTimeMinutes: 12,
  difficulty: 'medium',
  publishedAt: '2026-03-01T00:00:00.000Z',
  isFeatured: false,
};

describe('ArticleCard', () => {
  it('shows every required field and links to the article', () => {
    const html = renderToStaticMarkup(<ArticleCard article={ARTICLE} />);

    for (const text of [ARTICLE.title, ARTICLE.description, ARTICLE.categoryName, '12 min read']) {
      expect(html).toContain(text);
    }
    expect(html).toContain('href="/articles/load-balancing"');
    expect(html).toContain('dateTime="2026-03-01T00:00:00.000Z"');
  });

  it('falls back to the category illustration without a cover image', () => {
    expect(renderToStaticMarkup(<ArticleCard article={ARTICLE} />)).toContain('<svg');
  });

  it('uses the cover image when one exists', () => {
    const html = renderToStaticMarkup(
      <ArticleCard article={{ ...ARTICLE, coverImageUrl: 'https://cdn.example.com/cover.png' }} />,
    );
    expect(html).toContain('<img');
  });
});

describe('formatDate', () => {
  it('formats in UTC, so a date never shifts by timezone', () => {
    expect(formatDate('2026-03-01T00:00:00.000Z')).toBe('1 Mar 2026');
    expect(formatDate('2026-03-01T23:59:00.000Z')).toBe('1 Mar 2026');
  });
});

describe('contentLabel', () => {
  it('shows article counts and falls back to planned topics', () => {
    const only = (counts: Partial<TrackCounts>): TrackCounts => ({
      articleCount: 0,
      problemCount: 0,
      questionCount: 0,
      ...counts,
    });
    expect(contentLabel(only({ articleCount: 3 }), 12)).toBe('3 articles');
    expect(contentLabel(only({ articleCount: 1 }), 12)).toBe('1 article');
    expect(contentLabel(only({}), 12)).toBe('12 topics');
    expect(contentLabel(undefined, 12)).toBe('12 topics');
    expect(contentLabel(undefined, 1)).toBe('1 topic');
  });

  it('puts problems and questions before articles', () => {
    expect(contentLabel({ articleCount: 1, problemCount: 8, questionCount: 0 }, 12)).toBe(
      '8 problems · 1 article',
    );
    expect(contentLabel({ articleCount: 2, problemCount: 0, questionCount: 1 }, 12)).toBe(
      '1 question · 2 articles',
    );
    expect(contentLabel({ articleCount: 0, problemCount: 0, questionCount: 9 }, 12)).toBe(
      '9 questions',
    );
  });
});
