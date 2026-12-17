import {
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  AdminCurriculumModule,
  CategorySlug,
  ContentStatus,
  CurriculumArticleOption,
  CurriculumModuleInput,
} from '@backendmasters/shared';
import type { AdminContext } from '../../../common/auth/admin.guard.js';
import { databaseFailure, writeFailure } from '../../../common/http/database-error.js';
import { SupabaseService } from '../../../supabase/supabase.service.js';
import { articleState } from '../admin-articles.mapper.js';
import type { StatusChange } from '../learning/learning.repository.js';

const MODULE_COLUMNS = `id, position, slug, title, description, status, published_at, updated_at,
  categories(slug), curriculum_lessons(position, articles(id, slug, title, status, published_at))`;

interface ModuleRow {
  id: string;
  position: number;
  slug: string;
  title: string;
  description: string;
  status: ContentStatus;
  published_at: string | null;
  updated_at: string;
  categories: { slug: string };
  curriculum_lessons: {
    position: number;
    articles: {
      id: string;
      slug: string;
      title: string;
      status: ContentStatus;
      published_at: string | null;
    };
  }[];
}

export function toAdminModule(row: ModuleRow, now = new Date()): AdminCurriculumModule {
  return {
    id: row.id,
    number: row.position,
    slug: row.slug,
    title: row.title,
    description: row.description,
    categorySlug: row.categories.slug as CategorySlug,
    status: row.status,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    lessons: [...row.curriculum_lessons]
      .sort((a, b) => a.position - b.position)
      .map(({ articles: article }) => ({
        articleId: article.id,
        slug: article.slug,
        title: article.title,
        state: articleState(article.status, article.published_at, now),
      })),
  };
}

/** Database errors, explained in curriculum terms where the generic ones would mislead. */
export function curriculumWriteFailure(
  operation: string,
  error: { code?: string; message: string },
): HttpException {
  if (error.code === 'BM422') return new UnprocessableEntityException(error.message);
  if (error.code === 'BM404') return new NotFoundException('Module not found');
  if (error.code === 'BM409') {
    return new ConflictException(
      'This module changed since you opened it. Reload it, then make your edits again.',
    );
  }
  if (error.code === '23505' && error.message.includes('position')) {
    return new ConflictException('Another module already has that number');
  }
  return writeFailure(operation, error);
}

/** Every query runs as the signed-in administrator, so RLS applies to all of them. */
@Injectable()
export class AdminCurriculumRepository {
  constructor(private readonly supabase: SupabaseService) {}

  async list(admin: AdminContext): Promise<AdminCurriculumModule[]> {
    const { data, error } = await this.client(admin)
      .from('curriculum_modules')
      .select(MODULE_COLUMNS)
      .order('position')
      .limit(100);

    if (error) throw databaseFailure('Listing curriculum modules', error);
    return (data as unknown as ModuleRow[]).map((row) => toAdminModule(row));
  }

  async find(admin: AdminContext, id: string): Promise<AdminCurriculumModule | null> {
    const { data, error } = await this.client(admin)
      .from('curriculum_modules')
      .select(MODULE_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) throw databaseFailure('Reading a curriculum module', error);
    return data ? toAdminModule(data as unknown as ModuleRow) : null;
  }

  /** Creates or saves a module and its lessons in one transaction. Returns its id. */
  async save(
    admin: AdminContext,
    id: string | null,
    expectedUpdatedAt: string | null,
    input: CurriculumModuleInput,
  ): Promise<string> {
    const client = this.client(admin);
    const category = await client
      .from('categories')
      .select('id')
      .eq('slug', input.categorySlug)
      .single();
    if (category.error) throw databaseFailure('Finding a category', category.error);

    const { data, error } = await client.rpc('save_curriculum_module', {
      // The generated types don't allow null, though the function accepts it for new modules.
      p_id: id as string,
      p_expected_updated_at: expectedUpdatedAt as string,
      p_position: input.number,
      p_slug: input.slug,
      p_title: input.title,
      p_description: input.description,
      p_category_id: category.data.id,
      p_article_ids: input.articleIds,
    });

    if (error) throw curriculumWriteFailure('Saving a curriculum module', error);
    return data;
  }

  /** Returns false when no module has this id. */
  async setStatus(admin: AdminContext, id: string, change: StatusChange): Promise<boolean> {
    const values =
      change.status === 'published'
        ? { status: change.status, published_at: change.publishedAt }
        : { status: change.status };
    const { data, error } = await this.client(admin)
      .from('curriculum_modules')
      .update(values)
      .eq('id', id)
      .select('id');

    if (error) throw curriculumWriteFailure('Changing a curriculum module status', error);
    return data.length > 0;
  }

  /** Returns false when no module has this id. Its lessons go with it; the articles stay. */
  async delete(admin: AdminContext, id: string): Promise<boolean> {
    const { data, error } = await this.client(admin)
      .from('curriculum_modules')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) throw curriculumWriteFailure('Deleting a curriculum module', error);
    return data.length > 0;
  }

  /** Every article, with the module it's a lesson in, for the editor's picker. */
  async articleOptions(admin: AdminContext): Promise<CurriculumArticleOption[]> {
    const { data, error } = await this.client(admin)
      .from('articles')
      .select(
        'id, slug, title, status, published_at, curriculum_lessons(curriculum_modules(position))',
      )
      .order('title')
      .limit(1000);

    if (error) throw databaseFailure('Listing articles for the curriculum', error);
    const now = new Date();
    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      state: articleState(row.status, row.published_at, now),
      moduleNumber: row.curriculum_lessons?.curriculum_modules?.position ?? null,
    }));
  }

  private client(admin: AdminContext) {
    return this.supabase.clientForUser(admin.accessToken);
  }
}
