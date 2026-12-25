'use client';

import { useState } from 'react';
import { EXPERIENCE_LEVELS } from '@backendmasters/shared';
import { Button } from '@/components/ui/button';
import { LEVEL_NAMES, ofLevel, type LevelFilter, type Question } from '../question';
import { buildQuiz, gradeQuiz, SECONDS_PER_QUESTION, type Choices, type QuizItem } from '../quiz';
import type { QuizResult } from '../quiz';
import { bestScore } from '../study';
import { recordQuiz, useStudy } from '../study-store';
import { MIXED } from '../topics';
import { ChoiceGroup } from './choice-group';
import { QuizResults } from './quiz-results';
import { QuizRunner } from './quiz-runner';

const MIXED_LENGTHS = [10, 20, 30] as const;

type Phase =
  | { name: 'setup' }
  | { name: 'running'; items: QuizItem[]; deadline: number | null; isRetry: boolean }
  | { name: 'done'; results: QuizResult[]; outOfTime: boolean };

const LEVEL_OPTIONS = (['all', ...EXPERIENCE_LEVELS] as const).map((value) => ({
  value,
  label: LEVEL_NAMES[value],
}));

export function QuizPanel({
  topic,
  questions,
}: {
  /** The topic's slug, or MIXED for all of them. */
  topic: string;
  questions: readonly Question[];
}) {
  const mixed = topic === MIXED;
  const study = useStudy();
  const [phase, setPhase] = useState<Phase>({ name: 'setup' });
  const [level, setLevel] = useState<LevelFilter>('all');
  const [length, setLength] = useState<number>(mixed ? 20 : questions.length);
  const [timed, setTimed] = useState(mixed);

  const available = ofLevel(questions, level);
  const total = Math.min(length, available.length);

  const start = (from: readonly Question[], isRetry: boolean) => {
    const items = buildQuiz(from, length);
    const seconds = items.length * SECONDS_PER_QUESTION;
    setPhase({
      name: 'running',
      items,
      // A retry is for learning, so it explains as it goes.
      deadline: timed && !isRetry ? Date.now() + seconds * 1000 : null,
      isRetry,
    });
  };

  if (phase.name === 'running') {
    const { items, deadline, isRetry } = phase;
    const finish = (choices: Choices, outOfTime: boolean) => {
      const results = gradeQuiz(items, choices);
      const missed = results.filter(({ right }) => !right);
      recordQuiz(
        isRetry
          ? null
          : {
              topic,
              level,
              timed: deadline !== null,
              right: results.length - missed.length,
              total: results.length,
            },
        missed.map(({ item }) => item.question.key),
      );
      setPhase({ name: 'done', results, outOfTime });
    };
    return (
      <QuizRunner
        items={items}
        deadline={deadline}
        onFinish={finish}
        onQuit={() => setPhase({ name: 'setup' })}
      />
    );
  }

  if (phase.name === 'done') {
    const { results, outOfTime } = phase;
    return (
      <QuizResults
        results={results}
        outOfTime={outOfTime}
        mixed={mixed}
        onRetry={() =>
          start(
            results.filter(({ right }) => !right).map(({ item }) => item.question),
            true,
          )
        }
        onAgain={() => setPhase({ name: 'setup' })}
      />
    );
  }

  const best = study && bestScore(study, topic);
  return (
    <div className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
      <ChoiceGroup label="Level" options={LEVEL_OPTIONS} value={level} onChange={setLevel} />
      {mixed && (
        <ChoiceGroup
          label="Questions"
          options={MIXED_LENGTHS.map((value) => ({ value, label: String(value) }))}
          value={length}
          onChange={setLength}
        />
      )}
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={timed}
          onChange={(event) => setTimed(event.target.checked)}
          className="mt-1 size-4 accent-(--primary)"
        />
        <span>
          <span className="font-medium">Against the clock</span>
          <span className="block text-sm text-muted-foreground">
            A minute for each question, and the answers at the end. Without it, each answer is
            explained as you go.
          </span>
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Button size="lg" onClick={() => start(available, false)}>
          Start {total} questions
        </Button>
        {best && (
          <p className="text-sm text-muted-foreground">
            Best so far: {best.right} of {best.total}
            {best.level !== 'all' && `, ${LEVEL_NAMES[best.level]}`}
          </p>
        )}
      </div>
    </div>
  );
}
