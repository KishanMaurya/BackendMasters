import { Injectable } from '@nestjs/common';
import { databaseFailure } from '../../common/http/database-error.js';
import { SupabaseService } from '../../supabase/supabase.service.js';
import {
  PUBLIC_MODULE_COLUMNS,
  toPublishedModule,
  type PublicModuleRow,
  type PublishedModule,
} from './curriculum.mapper.js';

/** Uses the anonymous client, so RLS leaves only published modules and published lessons. */
@Injectable()
export class CurriculumRepository {
  constructor(private readonly supabase: SupabaseService) {}

  async findPublished(): Promise<PublishedModule[]> {
    const { data, error } = await this.supabase.publicClient
      .from('curriculum_modules')
      .select(PUBLIC_MODULE_COLUMNS)
      .eq('status', 'published')
      .order('position')
      .limit(100);

    if (error) throw databaseFailure('Reading the curriculum', error);
    return (data as unknown as PublicModuleRow[]).map(toPublishedModule);
  }
}
