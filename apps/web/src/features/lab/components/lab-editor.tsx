'use client';

import { useEffect, useMemo, useState } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { CHALLENGES, getChallenge, stacked, type Challenge } from '../challenges';
import type { Design } from '../design';
import { readLab } from '../lab-store';
import { Workspace } from './workspace';

interface Session {
  challengeId: string;
  initial: Design;
  replaced: Design | null;
}

/** Phones get the challenge laid out top to bottom. Read once, as the lab opens. */
const narrow = window.matchMedia('(max-width: 639px)').matches;

function challengeFor(id: string): Challenge {
  const challenge = getChallenge(id);
  return narrow ? stacked(challenge) : challenge;
}

function resume(challengeId: string): Session {
  const draft = readLab().drafts[challengeId];
  return { challengeId, initial: draft ?? challengeFor(challengeId).start, replaced: null };
}

/** Loaded in the browser only, because the reader's drafts live there. */
export default function LabEditor() {
  // Each challenge has its own link, such as /lab#flash-sale, which also survives a refresh.
  const [session, setSession] = useState(() =>
    resume(getChallenge(window.location.hash.slice(1)).id),
  );

  useEffect(() => {
    const follow = () => setSession(resume(getChallenge(window.location.hash.slice(1)).id));
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);

  function open(next: Session) {
    // Replacing doesn't fire "hashchange", so a saved design isn't swapped for the draft.
    window.history.replaceState(window.history.state, '', `#${next.challengeId}`);
    setSession(next);
  }

  // The same object while the challenge is open, because the workspace saves when it changes.
  const challenge = useMemo(() => challengeFor(session.challengeId), [session.challengeId]);

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Challenge" className="flex flex-wrap gap-1">
        {CHALLENGES.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === session.challengeId}
            onClick={() => id !== session.challengeId && open(resume(id))}
            className={buttonVariants({
              variant: id === session.challengeId ? 'secondary' : 'ghost',
              size: 'lg',
            })}
          >
            {name}
          </button>
        ))}
      </div>
      <Workspace
        key={session.challengeId}
        challenge={challenge}
        initial={session.initial}
        replaced={session.replaced}
        onOpenSaved={({ challenge: challengeId, design }) =>
          open({
            challengeId,
            initial: design,
            replaced: resume(challengeId).initial,
          })
        }
      />
    </div>
  );
}
