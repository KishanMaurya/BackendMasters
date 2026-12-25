import type { Challenge } from '@/features/lab/challenges';
import { CHALLENGES, FIRST_CHALLENGE } from '@/features/lab/challenges';
import { ALL_TERMS } from '@/features/glossary/glossary';
import type { Term } from '@/features/glossary/term';
import { EXAMPLES, type Example } from '@/features/playground/content';
import { ROADMAPS, type Roadmap } from '@/features/roadmaps/roadmaps';

/** What the homepage shows of each collection. Change the choices here. */

const ROADMAP_SLUGS = ['backend-engineer', 'system-design', 'dsa-interview'];
const TERM_SLUGS = [
  'idempotency',
  'backpressure',
  'circuit-breaker',
  'consistent-hashing',
  'transactional-outbox',
  'error-budget',
];
const EXAMPLE_ID = 'event-loop';

export const HOME_ROADMAPS: readonly Roadmap[] = ROADMAPS.filter(({ slug }) =>
  ROADMAP_SLUGS.includes(slug),
);
export const OTHER_ROADMAPS: readonly Roadmap[] = ROADMAPS.filter(
  ({ slug }) => !ROADMAP_SLUGS.includes(slug),
);
export const HOME_TERMS: readonly Term[] = ALL_TERMS.filter(({ slug }) =>
  TERM_SLUGS.includes(slug),
);
export const HOME_EXAMPLE = EXAMPLES.find(({ id }) => id === EXAMPLE_ID) as Example;
/** Whole systems to design. The first challenge has its own place on the page. */
export const HOME_CASE_STUDIES: readonly Challenge[] = CHALLENGES.filter(
  ({ id, goals }) => goals !== null && id !== FIRST_CHALLENGE.id,
);

export const PICK_COUNTS = {
  roadmaps: ROADMAP_SLUGS.length,
  terms: TERM_SLUGS.length,
} as const;
