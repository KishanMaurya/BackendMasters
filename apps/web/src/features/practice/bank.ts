import { EXPERIENCE_LEVELS } from '@backendmasters/shared';
import type { Question, TopicQuestions } from './question';
import { AWS } from './questions/aws';
import { DISTRIBUTED_SYSTEMS } from './questions/distributed-systems';
import { GO } from './questions/go';
import { JAVA } from './questions/java';
import { JAVASCRIPT } from './questions/javascript';
import { KAFKA } from './questions/kafka';
import { NODEJS } from './questions/nodejs';
import { POSTGRESQL } from './questions/postgresql';
import { REDIS } from './questions/redis';
import { SQL } from './questions/sql';
import { SYSTEM_DESIGN } from './questions/system-design';
import { TYPESCRIPT } from './questions/typescript';
import { TOPICS, type TopicSlug } from './topics';

const QUESTIONS: Record<TopicSlug, TopicQuestions> = {
  javascript: JAVASCRIPT,
  typescript: TYPESCRIPT,
  nodejs: NODEJS,
  java: JAVA,
  go: GO,
  sql: SQL,
  postgresql: POSTGRESQL,
  redis: REDIS,
  kafka: KAFKA,
  aws: AWS,
  'system-design': SYSTEM_DESIGN,
  'distributed-systems': DISTRIBUTED_SYSTEMS,
};

/** A topic's questions, easiest first. */
export function bankFor(topic: TopicSlug): Question[] {
  return EXPERIENCE_LEVELS.flatMap((level) =>
    QUESTIONS[topic][level].map((text) => ({ ...text, key: `${topic}/${text.id}`, topic, level })),
  );
}

export const allQuestions = (): Question[] => TOPICS.flatMap(({ slug }) => bankFor(slug));
