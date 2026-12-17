import { cacheLife, cacheTag } from 'next/cache';
import type {
  CurriculumModuleDetail,
  CurriculumModuleSummary,
  LessonContext,
} from '@backendmasters/shared';
import { CONTENT_CACHE_TAG } from '@/features/articles/queries';
import { ApiError, apiFetch } from '@/lib/api/client';

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function retrySoon() {
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
}

/** Null when the API can't be reached, which reads differently from an empty curriculum. */
export async function getCurriculum(): Promise<CurriculumModuleSummary[] | null> {
  'use cache';
  cacheLife('hours');
  cacheTag(CONTENT_CACHE_TAG);
  try {
    return (await apiFetch<CurriculumModuleSummary[]>('/curriculum')).data;
  } catch {
    retrySoon();
    return null;
  }
}

/** Null means it doesn't exist. Other failures throw, so an outage is never cached as a 404. */
export async function getCurriculumModule(slug: string): Promise<CurriculumModuleDetail | null> {
  'use cache';
  cacheLife('hours');
  cacheTag(CONTENT_CACHE_TAG);
  if (!SLUG_PATTERN.test(slug)) return null;
  try {
    return (await apiFetch<CurriculumModuleDetail>(`/curriculum/${slug}`)).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Where an article sits in the curriculum. A small enhancement, so any failure leaves it out. */
export async function getLessonContext(articleSlug: string): Promise<LessonContext | null> {
  'use cache';
  cacheLife('hours');
  cacheTag(CONTENT_CACHE_TAG);
  if (!SLUG_PATTERN.test(articleSlug)) return null;
  try {
    return (await apiFetch<LessonContext>(`/curriculum/lessons/${articleSlug}`)).data;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) retrySoon();
    return null;
  }
}
