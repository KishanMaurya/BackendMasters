'use client';

import { useState } from 'react';
import { allQuestions } from '../bank';
import { MIXED } from '../topics';
import { CardsPanel } from './cards-panel';
import { QuizPanel } from './quiz-panel';

/** The two tools that need every topic's questions at once. */
export default function AllTopicsView({ mode }: { mode: 'test' | 'review' }) {
  const [questions] = useState(allQuestions);
  return mode === 'test' ? (
    <QuizPanel topic={MIXED} questions={questions} />
  ) : (
    <CardsPanel questions={questions} started />
  );
}
