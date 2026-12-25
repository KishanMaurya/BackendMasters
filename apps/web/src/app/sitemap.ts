import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { contentPath } from '@backendmasters/shared';
import { CATEGORIES } from '@/features/catalog/categories';
import { isReady, moduleHref } from '@/features/curriculum/curriculum';
import { getCurriculum } from '@/features/curriculum/queries';
import { topicHref, TOPICS } from '@/features/practice/topics';
import { roadmapHref, ROADMAPS } from '@/features/roadmaps/roadmaps';
import { getSitemapEntries } from '@/features/seo/queries';
import { env } from '@/lib/env';

const STATIC_PATHS = [
  '/',
  '/learn',
  '/curriculum',
  '/lab',
  '/playground',
  '/practice',
  '/practice/test',
  '/glossary',
  '/articles',
  '/about',
  ...CATEGORIES.map(({ href }) => href),
  ...TOPICS.map(({ slug }) => topicHref(slug)),
  ...ROADMAPS.map(({ slug }) => roadmapHref(slug)),
];

/** Built per request from cached data, so publishing updates it like any other page. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const absolute = (path: string) => new URL(path, env.NEXT_PUBLIC_SITE_URL).href;
  const [entries, modules] = await Promise.all([getSitemapEntries(), getCurriculum()]);

  return [
    ...STATIC_PATHS.map((path) => ({ url: absolute(path) })),
    ...(modules ?? []).filter(isReady).map(({ slug }) => ({ url: absolute(moduleHref(slug)) })),
    ...(entries ?? []).map(({ kind, slug, updatedAt }) => ({
      url: absolute(contentPath(kind, slug)),
      lastModified: updatedAt,
    })),
  ];
}
