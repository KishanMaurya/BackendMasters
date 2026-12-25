'use client';

import { Bookmark } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { EXPERIENCE_LEVELS } from '@backendmasters/shared';
import { Button } from '@/components/ui/button';
import { LEVEL_NAMES, ofLevel, type LevelFilter, type Question } from '../question';
import { dayLabel, isDue, nextDue, nextState, sessionOf, type Grade, type Study } from '../study';
import { bookmarkCard, gradeCard, readStudy, today, useStudy, useToday } from '../study-store';
import { getTopic } from '../topics';
import { ChoiceGroup } from './choice-group';
import { CodeSample, RichText } from './rich-text';

const GRADES: readonly { grade: Grade; label: string }[] = [
  { grade: 'again', label: 'Forgot' },
  { grade: 'good', label: 'Got it' },
  { grade: 'easy', label: 'Easy' },
];
const LEVEL_OPTIONS = (['all', ...EXPERIENCE_LEVELS] as const).map((value) => ({
  value,
  label: LEVEL_NAMES[value],
}));
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

function Card({
  question,
  study,
  day,
  left,
  onGrade,
  onStop,
}: {
  question: Question;
  study: Study;
  day: number;
  left: number;
  onGrade: (grade: Grade) => void;
  onStop: () => void;
}) {
  const answerRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const { key, ask, code, answer, why, topic, level } = question;
  const saved = study.bookmarks.includes(key);
  const card = study.cards[key];
  return (
    <article aria-label="Flashcard" className="rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted-foreground">
          {getTopic(topic)?.name} · {LEVEL_NAMES[level]} · {left} left
        </p>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Bookmark this card"
          aria-pressed={saved}
          onClick={() => bookmarkCard(key, !saved)}
        >
          <Bookmark aria-hidden className={saved ? 'fill-primary text-primary' : undefined} />
        </Button>
      </div>
      <div className="flex min-h-40 flex-col justify-center gap-4 py-4">
        <p className="text-xl leading-relaxed font-medium">
          <RichText text={ask} />
        </p>
        {code && <CodeSample code={code} />}
      </div>
      {shown ? (
        <>
          <div ref={answerRef} tabIndex={-1} className="border-t pt-5 outline-none">
            <p className="text-lg font-medium text-primary">
              <RichText text={answer} />
            </p>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              <RichText text={why} />
            </p>
          </div>
          <div
            role="group"
            aria-label="How well did you know it?"
            className="mt-6 flex flex-wrap gap-2"
          >
            {GRADES.map(({ grade, label }) => (
              <Button
                key={grade}
                size="lg"
                variant={grade === 'good' ? 'default' : 'outline'}
                className="h-auto flex-1 flex-col gap-0 py-2 sm:flex-none sm:px-6"
                onClick={() => onGrade(grade)}
              >
                {label}
                <span className="text-xs font-normal">
                  {grade === 'again' ? 'soon' : dayLabel(nextState(card, grade, day).due, day)}
                </span>
              </Button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            size="lg"
            onClick={() => {
              flushSync(() => setShown(true));
              answerRef.current?.focus();
            }}
          >
            Show answer
          </Button>
          <Button size="lg" variant="ghost" onClick={onStop}>
            Stop
          </Button>
        </div>
      )}
    </article>
  );
}

/**
 * Cards due now, then a few new ones. `started` keeps to cards the reader has met or bookmarked,
 * for the deck that spans every topic.
 */
export function CardsPanel({
  questions,
  started = false,
}: {
  questions: readonly Question[];
  started?: boolean;
}) {
  const study = useStudy();
  const day = useToday();
  const [level, setLevel] = useState<LevelFilter>('all');
  const [only, setOnly] = useState<'all' | 'bookmarks'>('all');
  const [queue, setQueue] = useState<Question[] | null>(null);
  const [reviewed, setReviewed] = useState(0);
  const deckRef = useRef<HTMLDivElement>(null);

  // What's due is only known in the browser, just after the page loads.
  if (study === null || day === null) return <div className="h-64 rounded-xl border bg-card" />;

  const inDeck = ofLevel(questions, level).filter(
    ({ key }) =>
      (only === 'all' || study.bookmarks.includes(key)) &&
      (!started || key in study.cards || study.bookmarks.includes(key)),
  );
  const [current] = queue ?? [];

  /** The next card replaces the pressed button, so keep the reader's place for them. */
  const show = (next: Question[] | null) => {
    flushSync(() => setQueue(next));
    deckRef.current?.focus();
  };
  const begin = (cards: Question[]) => {
    setReviewed(0);
    show(cards);
  };
  const grade = (value: Grade) => {
    if (!current || !queue) return;
    gradeCard(current.key, value);
    setReviewed(reviewed + 1);
    const rest = queue.slice(1);
    // A forgotten card comes round again before the session ends.
    show(value === 'again' ? [...rest, current] : rest);
  };

  if (current && queue) {
    return (
      <div ref={deckRef} tabIndex={-1} className="outline-none">
        <Card
          key={`${current.key}:${reviewed}`}
          question={current}
          study={study}
          day={day}
          left={queue.length}
          onGrade={grade}
          onStop={() => show(null)}
        />
      </div>
    );
  }

  const session = sessionOf(study, inDeck, day);
  const due = session.filter(({ key }) => isDue(study, key, day)).length;
  const fresh = session.length - due;
  const next = nextDue(study, inDeck);
  const finished = queue !== null;
  return (
    <div
      ref={deckRef}
      tabIndex={-1}
      className="space-y-5 rounded-xl border bg-card p-5 outline-none sm:p-6"
    >
      <ChoiceGroup label="Level" options={LEVEL_OPTIONS} value={level} onChange={setLevel} />
      <ChoiceGroup
        label="Cards"
        options={[
          { value: 'all', label: 'All' },
          { value: 'bookmarks', label: 'Bookmarked' },
        ]}
        value={only}
        onChange={setOnly}
      />
      <div>
        {finished && <p className="font-medium">Done: {plural(reviewed, 'card')} reviewed.</p>}
        <p className={finished ? 'mt-1 text-muted-foreground' : 'font-medium'}>
          {session.length > 0
            ? [due > 0 && `${due} due today`, fresh > 0 && `${fresh} new`]
                .filter(Boolean)
                .join(', ')
            : inDeck.length === 0
              ? only === 'bookmarks'
                ? 'No bookmarked cards here. Bookmark one while you study.'
                : 'No cards yet. Start a topic, or take a quiz: what you miss becomes a card.'
              : next !== null
                ? `Nothing due. The next card comes back ${dayLabel(next, day)}.`
                : 'Nothing due.'}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Say your answer before you look. Cards you know come back later and later, up to four
          months apart. Ones you forget come back today.
        </p>
      </div>
      {session.length > 0 ? (
        <Button size="lg" onClick={() => begin(sessionOf(readStudy(), inDeck, today()))}>
          {finished ? 'Keep going' : 'Start'}
        </Button>
      ) : (
        inDeck.length > 0 && (
          <Button size="lg" variant="outline" onClick={() => begin([...inDeck])}>
            Study ahead
          </Button>
        )
      )}
    </div>
  );
}
