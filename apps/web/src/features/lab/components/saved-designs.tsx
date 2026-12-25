'use client';

import { Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { getChallenge } from '../challenges';
import { deleteDesign, saveDesign, useSavedDesigns } from '../lab-store';
import { MAX_NAME_LENGTH, MAX_SAVED, type SavedDesign } from '../saved';
import type { Design } from '../design';

export function SavedDesigns({
  challenge,
  design,
  onOpen,
}: {
  challenge: string;
  design: Design;
  onOpen: (saved: SavedDesign) => void;
}) {
  const saved = useSavedDesigns();
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const nameId = useId();

  function save() {
    const trimmed = name.trim();
    if (!trimmed) return setMessage('Give the design a name first.');
    const replacing = saved.some((item) => item.name === trimmed);
    if (!replacing && saved.length >= MAX_SAVED)
      return setMessage(`You have ${MAX_SAVED} saved designs. Delete one to make room.`);
    if (!saveDesign(trimmed, challenge, design))
      return setMessage('Your browser wouldn’t store it. Its storage may be full or turned off.');
    setMessage(replacing ? `Replaced “${trimmed}”.` : `Saved “${trimmed}”.`);
    setName('');
  }

  return (
    <section aria-labelledby="lab-saved" className="rounded-xl border bg-card p-4">
      <h3 id="lab-saved" className="font-heading text-lg font-medium">
        Your designs
      </h3>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="mt-3 flex gap-2"
      >
        <label htmlFor={nameId} className="sr-only">
          Name for this design
        </label>
        <input
          id={nameId}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          onChange={(event) => setName(event.target.value)}
          placeholder="Name this design"
          className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm"
        />
        <button type="submit" className={buttonVariants({ size: 'lg' })}>
          Save
        </button>
      </form>
      <p role="status" className="mt-2 text-xs text-muted-foreground">
        {message || 'Kept in this browser. Work in progress is saved as you go.'}
      </p>
      {saved.length > 0 && (
        <ul className="mt-3 divide-y border-t">
          {saved.map((item) => (
            <li key={item.id} className="flex items-center gap-2 py-2">
              <button
                type="button"
                onClick={() => onOpen(item)}
                className="min-w-0 flex-1 text-left text-sm hover:text-primary"
              >
                <span className="block truncate font-medium">{item.name}</span>
                <span className="block font-mono text-xs text-muted-foreground">
                  {getChallenge(item.challenge).name}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete ${item.name}`}
                onClick={() => deleteDesign(item.id)}
                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
              >
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
