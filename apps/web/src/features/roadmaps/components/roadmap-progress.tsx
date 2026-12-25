'use client';

import { Check, Plus } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';
import { doneAmong } from '@/features/learning/library';
import { followRoadmap, useLibrary } from '@/features/learning/library-store';
import { ProgressMeter } from '@/features/progress/components/progress-meter';

/** Steps ticked off. On cards it's hidden until there are some. */
export function RoadmapProgress({
  keys,
  name,
  hideWhenEmpty,
  className,
}: {
  keys: readonly string[];
  name: string;
  hideWhenEmpty?: boolean;
  className?: string;
}) {
  const library = useLibrary();
  const done = library ? doneAmong(library, keys) : 0;
  if (hideWhenEmpty && done === 0) return null;
  return (
    <ProgressMeter
      done={done}
      total={keys.length}
      label={`Your progress on ${name}`}
      className={className}
    />
  );
}

/** Puts the roadmap's next step on My learning. One is followed at a time. */
export function FollowButton({ slug }: { slug: string }) {
  const library = useLibrary();
  const following = library?.roadmap === slug;
  const Icon = following ? Check : Plus;
  return (
    <button
      type="button"
      aria-pressed={following}
      disabled={library === null}
      onClick={() => followRoadmap(following ? null : slug)}
      className={buttonVariants({ variant: following ? 'default' : 'outline', size: 'lg' })}
    >
      <Icon aria-hidden />
      {following ? 'Following' : 'Follow this roadmap'}
    </button>
  );
}
