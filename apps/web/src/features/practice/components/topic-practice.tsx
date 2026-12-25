'use client';

import { buttonVariants } from '@/components/ui/button-variants';
import { useHash } from '@/lib/use-hash';
import type { Question } from '../question';
import { CardsPanel } from './cards-panel';
import { QuizPanel } from './quiz-panel';

const MODES = [
  { id: 'quiz', label: 'Quiz' },
  { id: 'flashcards', label: 'Flashcards' },
];

/** The same questions as a quiz or as flashcards, each with its own link. */
export function TopicPractice({
  topic,
  questions,
}: {
  topic: string;
  questions: readonly Question[];
}) {
  const mode = useHash() === 'flashcards' ? 'flashcards' : 'quiz';
  return (
    <div className="space-y-5">
      <nav aria-label="Ways to practise">
        <ul className="flex gap-1">
          {MODES.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={id === mode ? 'true' : undefined}
                className={buttonVariants({
                  variant: id === mode ? 'secondary' : 'ghost',
                  size: 'lg',
                })}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {mode === 'quiz' ? (
        <QuizPanel topic={topic} questions={questions} />
      ) : (
        <CardsPanel questions={questions} />
      )}
    </div>
  );
}
