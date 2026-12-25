/** Contracts for the content-management API. Everything here sits behind AdminGuard. */
import type {
  CategorySlug,
  Difficulty,
  DsaExample,
  DsaSolutions,
  DsaTopic,
  ExperienceLevel,
  FeedbackReason,
  QuestionSource,
} from './content.js';

/** Reserved because routes such as GET /articles/slugs would shadow an article with that slug. */
export const RESERVED_ARTICLE_SLUGS: readonly string[] = ['slugs', 'popular'];
export const RESERVED_DSA_SLUGS: readonly string[] = ['slugs', 'topics'];
export const RESERVED_QUESTION_SLUGS: readonly string[] = ['slugs', 'facets', 'random'];

/** Where an article stands for readers. "scheduled" is published with a future date. */
export type ArticleState = 'draft' | 'scheduled' | 'published';

export const ARTICLE_STATES: readonly ArticleState[] = ['draft', 'scheduled', 'published'];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export interface AdminIdentity {
  id: string;
  displayName: string;
}

export interface AdminArticleListItem {
  id: string;
  slug: string;
  title: string;
  state: ArticleState;
  categorySlug: CategorySlug;
  categoryName: string;
  isFeatured: boolean;
  publishedAt: string | null;
  updatedAt: string;
  readingTimeMinutes: number;
}

export interface AdminArticle extends AdminArticleListItem {
  description: string;
  content: string;
  coverImageUrl: string | null;
  categoryId: string;
  difficulty: Difficulty | null;
  seoTitle: string | null;
  seoDescription: string | null;
  tagIds: string[];
}

export interface ArticleInput {
  slug: string;
  title: string;
  description: string;
  content: string;
  coverImageUrl: string | null;
  categoryId: string;
  difficulty: Difficulty | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isFeatured: boolean;
  tagIds: string[];
}

export interface ArticleUpdateInput extends ArticleInput {
  /** The updatedAt the editor loaded. A mismatch means someone saved in between. */
  expectedUpdatedAt: string;
}

/** `revalidated` is false when the content changed but the live site could not be told. */
export interface ContentChange<T> {
  result: T;
  revalidated: boolean;
}

export interface AdminCategory {
  id: string;
  slug: CategorySlug;
  name: string;
  description: string;
  sortOrder: number;
  articleCount: number;
}

export interface CategoryInput {
  name: string;
  description: string;
  sortOrder: number;
}

export interface AdminTag {
  id: string;
  slug: string;
  name: string;
  articleCount: number;
}

export interface TagInput {
  slug: string;
  name: string;
}

export interface DashboardStats {
  articles: { published: number; scheduled: number; drafts: number; featured: number };
  views: { total: number; last30Days: number };
  categories: number;
  tags: number;
  dsaProblems: number;
  interviewQuestions: number;
  recent: AdminArticleListItem[];
}

/** What readers said about one article. */
export interface ArticleFeedbackSummary {
  articleId: string;
  slug: string;
  title: string;
  helpful: number;
  notHelpful: number;
  reasons: Record<FeedbackReason, number>;
}

export interface UploadedImage {
  url: string;
}

/** Images are checked by their first bytes, and must match the type they were uploaded as. */
export const IMAGE_CONTENT_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type ImageContentType = (typeof IMAGE_CONTENT_TYPES)[number];

/**
 * A one-time link the browser uploads an image to, straight to storage. Images never pass
 * through the website's or the API's servers, which on Vercel and Lambda accept only a few MB.
 */
export interface ImageUploadTicket {
  path: string;
  uploadUrl: string;
}

export type ContentStatus = 'draft' | 'published';

export interface AdminDsaProblem {
  id: string;
  slug: string;
  title: string;
  topic: DsaTopic;
  difficulty: Difficulty;
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
  problemStatement: string;
  examples: DsaExample[];
  constraints: string[];
  bruteForceApproach: string;
  optimizedApproach: string;
  explanation: string;
  timeComplexity: string;
  spaceComplexity: string;
  dryRun: string;
  solutions: DsaSolutions;
}

export type DsaProblemInput = Omit<AdminDsaProblem, 'id' | 'status' | 'publishedAt' | 'updatedAt'>;

export interface AdminInterviewQuestion {
  id: string;
  slug: string;
  title: string;
  technology: string;
  topic: string;
  interviewCategory: string | null;
  level: ExperienceLevel;
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
  shortAnswer: string;
  detailedExplanation: string;
  practicalExample: string;
  codeExample: string | null;
  codeLanguage: string | null;
  sources: QuestionSource[];
  relatedQuestionIds: string[];
}

export type InterviewQuestionInput = Omit<
  AdminInterviewQuestion,
  'id' | 'status' | 'publishedAt' | 'updatedAt'
>;
