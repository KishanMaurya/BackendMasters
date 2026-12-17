import {
  lessonTopics,
  type CategorySlug,
  type CurriculumLesson,
  type CurriculumModuleDetail,
  type CurriculumModuleLink,
  type CurriculumModuleSummary,
  type Difficulty,
  type LessonContext,
} from '@backendmasters/shared';

export const PUBLIC_MODULE_COLUMNS = `position, slug, title, description, categories(slug),
  curriculum_lessons(position, articles!inner(slug, title, description, content,
  reading_time_minutes, difficulty))`;

export interface PublicModuleRow {
  position: number;
  slug: string;
  title: string;
  description: string;
  categories: { slug: string };
  curriculum_lessons: {
    position: number;
    articles: {
      slug: string;
      title: string;
      description: string;
      content: string;
      reading_time_minutes: number;
      difficulty: Difficulty | null;
    };
  }[];
}

/** A module with its published lessons in order, the shape everything else is built from. */
export interface PublishedModule {
  link: CurriculumModuleLink;
  description: string;
  categorySlug: CategorySlug;
  lessons: CurriculumLesson[];
}

export function toPublishedModule(row: PublicModuleRow): PublishedModule {
  const lessons = [...row.curriculum_lessons]
    .sort((a, b) => a.position - b.position)
    .map(({ articles: article }) => ({
      slug: article.slug,
      title: article.title,
      description: article.description,
      readingTimeMinutes: article.reading_time_minutes,
      difficulty: article.difficulty,
      topics: lessonTopics(article.content),
    }));

  return {
    link: { slug: row.slug, number: row.position, title: row.title },
    description: row.description,
    categorySlug: row.categories.slug as CategorySlug,
    lessons,
  };
}

function totals(lessons: CurriculumLesson[]) {
  return {
    topicCount: lessons.reduce((sum, lesson) => sum + lesson.topics.length, 0),
    minutes: lessons.reduce((sum, lesson) => sum + lesson.readingTimeMinutes, 0),
  };
}

export function toModuleSummary(module: PublishedModule): CurriculumModuleSummary {
  return {
    ...module.link,
    description: module.description,
    categorySlug: module.categorySlug,
    lessons: module.lessons.map(({ slug, title }) => ({ slug, title })),
    ...totals(module.lessons),
  };
}

/** Modules must be in order. Previous and next skip modules with no lessons yet. */
export function toModuleDetail(
  modules: PublishedModule[],
  slug: string,
): CurriculumModuleDetail | null {
  const index = modules.findIndex((module) => module.link.slug === slug);
  const module = modules[index];
  if (!module) return null;

  const ready = (candidate: PublishedModule) => candidate.lessons.length > 0;
  return {
    ...module.link,
    description: module.description,
    categorySlug: module.categorySlug,
    lessons: module.lessons,
    ...totals(module.lessons),
    previous: modules.slice(0, index).findLast(ready)?.link ?? null,
    next: modules.slice(index + 1).find(ready)?.link ?? null,
  };
}

/** Where an article sits in the curriculum, or null when it isn't a lesson. */
export function toLessonContext(
  modules: PublishedModule[],
  articleSlug: string,
): LessonContext | null {
  for (const [index, module] of modules.entries()) {
    const position = module.lessons.findIndex((lesson) => lesson.slug === articleSlug);
    if (position === -1) continue;

    const link = (offset: number) => {
      const lesson = module.lessons[position + offset];
      return lesson ? { slug: lesson.slug, title: lesson.title } : null;
    };
    const next = link(1);
    return {
      module: module.link,
      number: position + 1,
      total: module.lessons.length,
      previous: link(-1),
      next,
      nextModule: next
        ? null
        : (modules.slice(index + 1).find((later) => later.lessons.length > 0)?.link ?? null),
    };
  }
  return null;
}
