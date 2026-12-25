import { Injectable } from '@nestjs/common';
import type { ArticleFeedbackSummary } from '@backendmasters/shared';
import type { AdminContext } from '../../common/auth/admin.guard.js';
import { databaseFailure } from '../../common/http/database-error.js';
import { SupabaseService } from '../../supabase/supabase.service.js';

const LIST_LIMIT = 200;

@Injectable()
export class FeedbackRepository {
  constructor(private readonly supabase: SupabaseService) {}

  /** Articles with any feedback, the ones that most often didn't help first. */
  async summarize(admin: AdminContext): Promise<ArticleFeedbackSummary[]> {
    const { data, error } = await this.supabase
      .clientForUser(admin.accessToken)
      .from('article_feedback_summary')
      .select('*')
      .order('not_helpful', { ascending: false })
      .order('helpful', { ascending: false })
      .order('title')
      .limit(LIST_LIMIT);

    if (error) throw databaseFailure('Reading article feedback', error);
    // Types generated for a view allow null in every column. These come from a join and counts.
    return data.map((row) => ({
      articleId: row.article_id ?? '',
      slug: row.slug ?? '',
      title: row.title ?? '',
      helpful: row.helpful ?? 0,
      notHelpful: row.not_helpful ?? 0,
      reasons: {
        unclear: row.unclear ?? 0,
        incomplete: row.incomplete ?? 0,
        incorrect: row.incorrect ?? 0,
        level: row.level ?? 0,
        other: row.other ?? 0,
      },
    }));
  }
}
