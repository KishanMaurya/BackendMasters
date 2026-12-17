import type { ArticleState, ContentStatus } from './admin.js';
import type { CategorySlug, Difficulty } from './content.js';

/**
 * The curriculum: numbered modules, each an ordered list of articles taught as lessons. A
 * lesson's topics are its article's H2 sections.
 */

export interface CurriculumLessonSummary {
  slug: string;
  title: string;
}

export interface CurriculumModuleSummary {
  slug: string;
  /** "Module 01". */
  number: number;
  title: string;
  description: string;
  categorySlug: CategorySlug;
  /** Published lessons only, in order. Empty means the module is coming soon. */
  lessons: CurriculumLessonSummary[];
  topicCount: number;
  minutes: number;
}

export interface CurriculumLesson extends CurriculumLessonSummary {
  description: string;
  readingTimeMinutes: number;
  difficulty: Difficulty | null;
  /** The article's H2 headings, in order. */
  topics: string[];
}

export interface CurriculumModuleDetail extends Omit<CurriculumModuleSummary, 'lessons'> {
  lessons: CurriculumLesson[];
  previous: CurriculumModuleLink | null;
  next: CurriculumModuleLink | null;
}

export interface CurriculumModuleLink {
  slug: string;
  number: number;
  title: string;
}

/** Where an article sits in the curriculum, for its page. */
export interface LessonContext {
  module: CurriculumModuleLink;
  /** 1-based, among the module's published lessons. */
  number: number;
  total: number;
  previous: CurriculumLessonSummary | null;
  /** The next lesson, or null on the last one, when the next module takes over. */
  next: CurriculumLessonSummary | null;
  nextModule: CurriculumModuleLink | null;
}

export interface AdminCurriculumLesson {
  articleId: string;
  slug: string;
  title: string;
  state: ArticleState;
}

export interface AdminCurriculumModule {
  id: string;
  number: number;
  slug: string;
  title: string;
  description: string;
  categorySlug: CategorySlug;
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
  lessons: AdminCurriculumLesson[];
}

export interface CurriculumModuleInput {
  number: number;
  slug: string;
  title: string;
  description: string;
  categorySlug: CategorySlug;
  /** In lesson order. */
  articleIds: string[];
}

/** An article the editor can add, and the module it's already in, if any. */
export interface CurriculumArticleOption {
  id: string;
  slug: string;
  title: string;
  state: ArticleState;
  moduleNumber: number | null;
}

export const CURRICULUM_LIMITS = {
  number: { min: 1, max: 99 },
  title: 120,
  description: 400,
  lessons: 50,
} as const;

/** "Module 01". */
export function moduleLabel(number: number): string {
  return `Module ${String(number).padStart(2, '0')}`;
}

/**
 * The H2 headings of an article, as plain text. Headings inside code blocks don't count, and
 * inline Markdown is reduced to its text, which is what the heading's anchor is made from.
 */
export function lessonTopics(markdown: string): string[] {
  const topics: string[] = [];
  let fence: string | null = null;

  for (const line of markdown.split('\n')) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (fence === null) fence = marker;
      else if (marker.startsWith(fence)) fence = null;
      continue;
    }
    if (fence !== null) continue;

    const heading = /^ {0,3}##[ \t]+(.+?)[ \t#]*$/.exec(line)?.[1];
    if (heading) topics.push(plainText(heading));
  }
  return topics.filter(Boolean);
}

function plainText(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')
    .trim();
}
