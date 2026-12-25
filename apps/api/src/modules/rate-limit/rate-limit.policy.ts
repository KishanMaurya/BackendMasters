import type { RateLimitBucket } from '@backendmasters/shared';
import type { WindowRule } from './fixed-window-limiter.js';

const MINUTE = 60_000;

/** Per reader, as the website identifies them. Generous for people, tight for scripts. */
export const BUCKET_RULES: Record<RateLimitBucket, WindowRule> = {
  // Suggestions fire as someone types, so a real search can take several.
  search: { limit: 60, windowMs: MINUTE },
  // Each browser already sends one view per article per day.
  'article-view': { limit: 30, windowMs: 10 * MINUTE },
  // One answer an article, so this is a quick reader going through several.
  'article-feedback': { limit: 10, windowMs: 10 * MINUTE },
  'sign-in-address': { limit: 10, windowMs: 15 * MINUTE },
  'sign-in-account': { limit: 5, windowMs: 15 * MINUTE },
};

/** For anyone calling the API directly rather than through the website. */
export const DIRECT_RULE: WindowRule = { limit: 300, windowMs: MINUTE };
