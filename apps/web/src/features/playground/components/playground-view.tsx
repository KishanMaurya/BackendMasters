'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { exerciseKey } from '@/features/learning/library';
import { markDone, useLibrary } from '@/features/learning/library-store';
import { useHash } from '@/lib/use-hash';
import { EXAMPLES, exampleProgram, EXERCISES, exerciseProgram } from '../content';
import Workbench from './workbench';

function Picker({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
      <h2 className="w-20 shrink-0 font-mono text-xs text-muted-foreground">{label}</h2>
      <ul className="flex flex-wrap gap-1">{children}</ul>
    </div>
  );
}

export default function PlaygroundView() {
  // Each program has its own link, such as /playground#lru-cache.
  const id = useHash();
  const library = useLibrary();
  const exercise = EXERCISES.find((item) => item.id === id);
  const example = exercise ? undefined : (EXAMPLES.find((item) => item.id === id) ?? EXAMPLES[0]);
  const selected = exercise ?? example;
  if (!selected) return null;

  const isDone = (item: string) => library !== null && exerciseKey(item) in library.done;
  const link = (item: { id: string; name: string }, done = false) => (
    <li key={item.id}>
      <a
        href={`#${item.id}`}
        aria-current={item === selected ? 'true' : undefined}
        className={buttonVariants({ variant: item === selected ? 'secondary' : 'ghost' })}
      >
        {item.name}
        {done && <Check aria-label="Solved" className="text-primary" />}
      </a>
    </li>
  );

  return (
    <div className="space-y-6">
      <nav aria-label="Programs" className="space-y-3">
        <Picker label="Examples">{EXAMPLES.map((item) => link(item))}</Picker>
        <Picker label="Exercises">{EXERCISES.map((item) => link(item, isDone(item.id)))}</Picker>
      </nav>
      <div className="max-w-3xl">
        <h2 className="text-2xl font-semibold tracking-tight">{selected.name}</h2>
        <p className="mt-2 text-muted-foreground">{exercise?.brief ?? example?.about}</p>
        {example && (
          <p className="mt-2 text-sm">
            <span className="text-primary">Try this:</span> {example.tryThis}
          </p>
        )}
      </div>
      {exercise ? (
        <Workbench
          key={exercise.id}
          program={exerciseProgram(exercise)}
          onSolved={() => markDone(exerciseKey(exercise.id), true)}
          solvedNote={
            <>
              <p className="font-medium">Every check passes.</p>
              <p className="mt-1 text-muted-foreground">{exercise.lesson}</p>
            </>
          }
        />
      ) : (
        example && <Workbench key={example.id} program={exampleProgram(example)} />
      )}
    </div>
  );
}
