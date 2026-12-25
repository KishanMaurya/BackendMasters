import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';

/** Leads from reading answers to recalling them. */
export function PracticeInvite() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
      <div>
        <h3 className="font-heading text-lg font-medium">Quizzes and flashcards</h3>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Quick questions on twelve topics, from JavaScript to Kafka. What you miss comes back until
          you know it.
        </p>
      </div>
      <Link href="/practice" className={buttonVariants({ size: 'lg' })}>
        Start practising
        <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
