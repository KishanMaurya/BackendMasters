'use client';

import Link from 'next/link';
import { contentPath } from '@backendmasters/shared';
import { useLibrary } from '@/features/learning/library-store';
import { LinkRows, type LinkRow } from './link-rows';

/** The way back in for someone who has been here before. Nothing for anyone else. */
export function WelcomeBack({
  roadmaps,
}: {
  roadmaps: readonly { slug: string; name: string; href: string }[];
}) {
  const library = useLibrary();
  const last = library?.recent[0];
  const following = roadmaps.find(({ slug }) => slug === library?.roadmap);

  const rows: LinkRow[] = [];
  if (last) {
    rows.push({
      href: contentPath(last.kind, last.slug),
      title: last.title,
      detail: 'Last opened',
    });
  }
  if (following) {
    rows.push({ href: following.href, title: following.name, detail: 'Roadmap you’re following' });
  }
  if (rows.length === 0) return null;

  return (
    <div role="group" aria-label="Carry on" className="space-y-3">
      <LinkRows rows={rows} />
      <Link href="/my-learning" className="text-sm text-primary hover:underline">
        Everything on My learning
      </Link>
    </div>
  );
}
