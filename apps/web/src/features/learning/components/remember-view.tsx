'use client';

import { useEffect } from 'react';
import type { ContentKind } from '@backendmasters/shared';
import { rememberView } from '../library-store';

/** Lists this page under "Recently viewed" on My learning. */
export function RememberView({
  kind,
  slug,
  title,
}: {
  kind: ContentKind;
  slug: string;
  title: string;
}) {
  useEffect(() => rememberView({ kind, slug, title }), [kind, slug, title]);
  return null;
}
