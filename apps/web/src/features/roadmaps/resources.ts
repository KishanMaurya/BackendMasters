import type { DsaTopic } from '@backendmasters/shared';
import { listingHref } from '../articles/listing-params';
import { topicAnchor } from '../catalog/categories';
import { dsaHref } from '../dsa/listing-params';
import { interviewHref } from '../interview/listing-params';
import { topicHref } from '../practice/topics';
import type { Source } from './steps';

/** What's published, by where it would be found. Missing means none, or that we couldn't check. */
export interface Published {
  /** Articles by topic tag, in any track. */
  articles: Record<string, number>;
  problems: Partial<Record<DsaTopic, number>>;
  /** Questions by listing address. */
  questions: Record<string, number>;
}

export interface Resource {
  label: string;
  href: string;
}

export function questionsHref({ level, technology }: Extract<Source, { type: 'questions' }>) {
  return interviewHref({ level, technology });
}

const count = (total: number, word: string) => `${total} ${word}${total === 1 ? '' : 's'}`;

/** Links for the sources that have something in them. The lab, exercises and quizzes are always there. */
export function resourcesFor(sources: readonly Source[], published: Published): Resource[] {
  return sources.flatMap((source): Resource[] => {
    switch (source.type) {
      case 'lab':
        return [{ label: 'Open the lab', href: `/lab#${source.challenge}` }];
      case 'exercise':
        return [{ label: 'Exercise', href: `/playground#${source.id}` }];
      case 'quiz':
        return [{ label: 'Quiz', href: topicHref(source.topic) }];
      case 'articles': {
        const tag = topicAnchor(source.topic);
        const total = published.articles[tag] ?? 0;
        if (total === 0) return [];
        return [{ label: count(total, 'article'), href: listingHref({ tag }) }];
      }
      case 'problems': {
        const total = published.problems[source.topic] ?? 0;
        if (total === 0) return [];
        return [{ label: count(total, 'problem'), href: dsaHref({ topic: source.topic }) }];
      }
      case 'questions': {
        const href = questionsHref(source);
        const total = published.questions[href] ?? 0;
        return total === 0 ? [] : [{ label: count(total, 'question'), href }];
      }
    }
  });
}
