import {
  FEEDBACK_REASONS,
  type ArticleFeedbackInput,
  type FeedbackReason,
} from '@backendmasters/shared';
import { isValidSlug } from './views';

export const FEEDBACK_ENDPOINT = '/api/article-feedback';
export const FEEDBACK_STORAGE_KEY = 'bm-feedback';

const MAX_BODY_LENGTH = 512;
/** Enough for years of reading. Past it, the oldest could be asked about again. */
const MAX_REMEMBERED = 500;

export type ArticleFeedbackRequest = ArticleFeedbackInput & { slug: string };

const isReason = (value: unknown): value is FeedbackReason =>
  FEEDBACK_REASONS.some((reason) => reason === value);

/** What a browser sent, or null when it isn't an answer we'd have offered. */
export function parseFeedback(text: string): ArticleFeedbackRequest | null {
  if (text.length > MAX_BODY_LENGTH) return null;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof body !== 'object' || body === null) return null;
  const { slug, helpful, reason } = body as Record<string, unknown>;
  if (!isValidSlug(slug) || typeof helpful !== 'boolean') return null;
  if (helpful || reason === undefined) return { slug, helpful };
  return isReason(reason) ? { slug, helpful, reason } : null;
}

/** The articles this browser has answered about, so it isn't asked again. */
export function parseAnswered(raw: string | null): readonly string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isValidSlug).slice(-MAX_REMEMBERED) : [];
  } catch {
    return [];
  }
}

export function withAnswered(answered: readonly string[], slug: string): readonly string[] {
  return [...answered.filter((other) => other !== slug), slug].slice(-MAX_REMEMBERED);
}
