'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';
import { bestScore, dueCount } from '../study';
import { useStudy, useToday } from '../study-store';

/** "Best 9 of 10", once there's a score. */
export function TopicScore({ topic }: { topic: string }) {
  const study = useStudy();
  const best = study && bestScore(study, topic);
  if (!best) return null;
  return (
    <span className="text-primary">
      Best {best.right} of {best.total}
    </span>
  );
}

/** Leads back to cards that are due. Nothing until there are some. */
export function DueCards() {
  const study = useStudy();
  const day = useToday();
  const due = study && day !== null ? dueCount(study, day) : 0;
  if (due === 0) return null;
  return (
    <Link href="/practice/review" className={buttonVariants({ size: 'lg' })}>
      Review {due} due {due === 1 ? 'card' : 'cards'}
      <ArrowRight aria-hidden />
    </Link>
  );
}
