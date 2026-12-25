'use client';

import { Bookmark } from 'lucide-react';
import type { ContentKind } from '@backendmasters/shared';
import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/utils';
import { isSaved } from '../library';
import { saveItem, useLibrary } from '../library-store';

/** Keeps an article, problem or question on My learning, in this browser. */
export function SaveButton({
  kind,
  slug,
  title,
}: {
  kind: ContentKind;
  slug: string;
  title: string;
}) {
  const library = useLibrary();
  const saved = library !== null && isSaved(library, { kind, slug });
  return (
    <button
      type="button"
      aria-pressed={saved}
      disabled={library === null}
      onClick={() => saveItem({ kind, slug, title }, !saved)}
      className={buttonVariants({ variant: 'outline' })}
    >
      <Bookmark aria-hidden className={cn(saved && 'fill-primary text-primary')} />
      {saved ? 'Saved' : 'Save for later'}
    </button>
  );
}
