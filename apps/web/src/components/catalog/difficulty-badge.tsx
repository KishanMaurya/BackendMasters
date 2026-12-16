import {
  EXPERIENCE_LEVEL_LABELS,
  type Difficulty,
  type ExperienceLevel,
} from '@backendmasters/shared';

const PILL =
  'inline-flex rounded-full border px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground';

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`${PILL} capitalize`}>{difficulty}</span>;
}

/** Who an interview question is for. */
export function LevelBadge({ level }: { level: ExperienceLevel }) {
  return <span className={PILL}>{EXPERIENCE_LEVEL_LABELS[level]}</span>;
}
