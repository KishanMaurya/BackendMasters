import { Injectable } from '@nestjs/common';
import type { ArticleDetail, ArticleSummary, FeedbackReason } from '@backendmasters/shared';
import { databaseFailure } from '../../common/http/database-error.js';
import { SupabaseService } from '../../supabase/supabase.service.js';
import {
  toArticleDetail,
  toArticleSummary,
  type ArticleDetailRow,
  type ArticleSummaryRow,
} from './articles.mapper.js';
import type { ListArticlesQuery } from './dto/list-articles.query.js';

const SUMMARY_COLUMNS = `id, slug, title, description, cover_image_url, reading_time_minutes,
  difficulty, published_at, is_featured, category:categories!inner(slug, name)`;
const TAG_FILTER = ', tag_filter:article_tags!inner(tags!inner(slug))';
const DETAIL_COLUMNS = `${SUMMARY_COLUMNS}, content, seo_title, seo_description, updated_at,
  author:profiles(display_name, avatar_url), article_tags(tags(slug, name))`;

/** Some of the most read may since have been unpublished, so more are looked up than returned. */
const POPULAR_SPARE = 10;

/** PostgREST's error for a page starting beyond the last row. */
const RANGE_NOT_SATISFIABLE = 'PGRST103';

export interface ArticlePage {
  items: ArticleSummary[];
  total: number;
}

@Injectable()
export class ArticlesRepository {
  constructor(private readonly supabase: SupabaseService) {}

  /** Uses the anonymous client, so RLS limits results to published articles that are due. */
  async findPublished(query: ListArticlesQuery): Promise<ArticlePage> {
    const from = (query.page - 1) * query.pageSize;
    const { data, count, error } = await this.listQuery(query).range(
      from,
      from + query.pageSize - 1,
    );

    if (error?.code === RANGE_NOT_SATISFIABLE) {
      return { items: [], total: await this.countPublished(query) };
    }
    if (error) throw databaseFailure('Listing articles', error);

    // The select string is built at runtime, so its result type can't be inferred.
    const rows = data as unknown as ArticleSummaryRow[];
    return { items: rows.map(toArticleSummary), total: count ?? 0 };
  }

  async findBySlug(slug: string): Promise<ArticleDetail | null> {
    const { data, error } = await this.supabase.publicClient
      .from('articles')
      .select(DETAIL_COLUMNS)
      .eq('status', 'published')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw databaseFailure('Reading an article', error);
    return data ? toArticleDetail(data as unknown as ArticleDetailRow) : null;
  }

  /** Records one view, returning false when no published article has this slug. */
  async recordView(slug: string): Promise<boolean> {
    const id = await this.findPublishedId(slug);
    if (!id) return false;

    const { error } = await this.supabase.adminClient
      .from('article_views')
      .insert({ article_id: id });
    if (error) throw databaseFailure('Recording an article view', error);
    return true;
  }

  /** Records one answer, returning false when no published article has this slug. */
  async recordFeedback(
    slug: string,
    helpful: boolean,
    reason: FeedbackReason | null,
  ): Promise<boolean> {
    const id = await this.findPublishedId(slug);
    if (!id) return false;

    const { error } = await this.supabase.adminClient
      .from('article_feedback')
      .insert({ article_id: id, helpful, reason });
    if (error) throw databaseFailure('Recording article feedback', error);
    return true;
  }

  /**
   * Readers can't write views or feedback, so only those inserts use the server's own client. This
   * lookup uses the anonymous one, so RLS decides what counts as published and due. Nothing about
   * the reader is stored.
   */
  private async findPublishedId(slug: string): Promise<string | null> {
    const { data, error } = await this.supabase.publicClient
      .from('articles')
      .select('id')
      .eq('status', 'published')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw databaseFailure('Finding a published article', error);
    return data?.id ?? null;
  }

  /**
   * Most read first. Readers can't see view counts, so the server's own client reads the order,
   * and the anonymous one reads the articles, so RLS still decides which are published and due.
   */
  async findPopular(limit: number): Promise<ArticleSummary[]> {
    const { data: ranked, error: rankError } = await this.supabase.adminClient
      .from('popular_articles')
      .select('article_id')
      .order('views', { ascending: false })
      .order('last_viewed_at', { ascending: false })
      .limit(limit + POPULAR_SPARE);
    if (rankError) throw databaseFailure('Ranking articles by views', rankError);

    // Every column of a view is typed as nullable.
    const ids = ranked.map((row) => row.article_id).filter((id) => id !== null);
    if (ids.length === 0) return [];

    const { data, error } = await this.supabase.publicClient
      .from('articles')
      .select(SUMMARY_COLUMNS)
      .eq('status', 'published')
      .in('id', ids);
    if (error) throw databaseFailure('Reading popular articles', error);

    const articles = new Map(
      (data as unknown as ArticleSummaryRow[]).map((row) => [row.id, toArticleSummary(row)]),
    );
    return ids.flatMap((id) => articles.get(id) ?? []).slice(0, limit);
  }

  /** Every published slug, for prerendering. PostgREST caps a response at 1000 rows. */
  async findAllSlugs(): Promise<string[]> {
    const { data, error } = await this.supabase.publicClient
      .from('articles')
      .select('slug')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(1000);

    if (error) throw databaseFailure('Listing article slugs', error);
    return data.map((row) => row.slug);
  }

  private async countPublished(query: ListArticlesQuery): Promise<number> {
    const { count, error } = await this.listQuery(query);
    if (error) throw databaseFailure('Counting articles', error);
    return count ?? 0;
  }

  private listQuery(query: ListArticlesQuery) {
    const columns: string = query.tag ? SUMMARY_COLUMNS + TAG_FILTER : SUMMARY_COLUMNS;
    let request = this.supabase.publicClient
      .from('articles')
      .select(columns, { count: 'exact' })
      .eq('status', 'published');

    if (query.category) request = request.eq('categories.slug', query.category);
    if (query.tag) request = request.eq('article_tags.tags.slug', query.tag);
    if (query.difficulty) request = request.eq('difficulty', query.difficulty);
    if (query.featured !== undefined) request = request.eq('is_featured', query.featured);

    return request.order('published_at', { ascending: false }).order('id', { ascending: true });
  }
}
