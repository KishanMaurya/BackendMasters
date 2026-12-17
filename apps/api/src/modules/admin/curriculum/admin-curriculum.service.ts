import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  AdminCurriculumModule,
  ContentChange,
  CurriculumArticleOption,
  CurriculumModuleInput,
} from '@backendmasters/shared';
import type { AdminContext } from '../../../common/auth/admin.guard.js';
import { resolvePublishDate } from '../admin-articles.service.js';
import { RevalidationService } from '../revalidation.service.js';
import { AdminCurriculumRepository } from './admin-curriculum.repository.js';

@Injectable()
export class AdminCurriculumService {
  constructor(
    private readonly modules: AdminCurriculumRepository,
    private readonly revalidation: RevalidationService,
  ) {}

  list(admin: AdminContext): Promise<AdminCurriculumModule[]> {
    return this.modules.list(admin);
  }

  articleOptions(admin: AdminContext): Promise<CurriculumArticleOption[]> {
    return this.modules.articleOptions(admin);
  }

  async get(admin: AdminContext, id: string): Promise<AdminCurriculumModule> {
    const module = await this.modules.find(admin, id);
    if (!module) throw new NotFoundException('Module not found');
    return module;
  }

  async create(admin: AdminContext, input: CurriculumModuleInput): Promise<AdminCurriculumModule> {
    return this.get(admin, await this.modules.save(admin, null, null, input));
  }

  async update(
    admin: AdminContext,
    id: string,
    { expectedUpdatedAt, ...input }: CurriculumModuleInput & { expectedUpdatedAt: string },
  ): Promise<ContentChange<AdminCurriculumModule>> {
    await this.modules.save(admin, id, expectedUpdatedAt, input);
    const result = await this.get(admin, id);
    // A draft module isn't on the site, so there's nothing to refresh.
    if (result.status === 'draft') return { result, revalidated: true };
    return this.changed(result);
  }

  /** A module with no published lessons yet is allowed: it shows as coming soon. */
  async publish(admin: AdminContext, id: string): Promise<ContentChange<AdminCurriculumModule>> {
    const module = await this.get(admin, id);
    await this.modules.setStatus(admin, id, {
      status: 'published',
      publishedAt: resolvePublishDate(undefined, module.publishedAt),
    });
    return this.changed(await this.get(admin, id));
  }

  async unpublish(admin: AdminContext, id: string): Promise<ContentChange<AdminCurriculumModule>> {
    const found = await this.modules.setStatus(admin, id, { status: 'draft' });
    if (!found) throw new NotFoundException('Module not found');
    return this.changed(await this.get(admin, id));
  }

  async delete(admin: AdminContext, id: string): Promise<{ revalidated: boolean }> {
    const found = await this.modules.delete(admin, id);
    if (!found) throw new NotFoundException('Module not found');
    return { revalidated: await this.revalidation.revalidateContent() };
  }

  private async changed<T>(result: T): Promise<ContentChange<T>> {
    return { result, revalidated: await this.revalidation.revalidateContent() };
  }
}
