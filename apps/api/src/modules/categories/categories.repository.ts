import { Injectable } from '@nestjs/common';
import type { CategorySlug, CategorySummary } from '@backendmasters/shared';
import { databaseFailure } from '../../common/http/database-error.js';
import { SupabaseService } from '../../supabase/supabase.service.js';

/** The tracks whose problems and questions live in their own tables. */
const PROBLEM_TRACK: CategorySlug = 'dsa';
const QUESTION_TRACK: CategorySlug = 'interview-questions';

/** Uses the anonymous client, so RLS limits every count to published content that is due. */
@Injectable()
export class CategoriesRepository {
  constructor(private readonly supabase: SupabaseService) {}

  async findAll(): Promise<CategorySummary[]> {
    const client = this.supabase.publicClient;
    const [categories, problems, questions] = await Promise.all([
      client
        .from('category_summaries')
        .select('slug, name, description, article_count')
        .order('sort_order'),
      client
        .from('dsa_problems')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published'),
      client
        .from('interview_questions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published'),
    ]);

    if (categories.error) throw databaseFailure('Listing categories', categories.error);
    if (problems.error) throw databaseFailure('Counting DSA problems', problems.error);
    if (questions.error) throw databaseFailure('Counting interview questions', questions.error);

    return categories.data.map((row) => ({
      slug: row.slug as CategorySlug,
      name: row.name ?? '',
      description: row.description ?? '',
      articleCount: row.article_count ?? 0,
      problemCount: row.slug === PROBLEM_TRACK ? (problems.count ?? 0) : 0,
      questionCount: row.slug === QUESTION_TRACK ? (questions.count ?? 0) : 0,
    }));
  }
}
