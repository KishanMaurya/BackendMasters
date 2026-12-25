import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';

/** Leads from the DSA problems to the backend exercises. */
export function PlaygroundInvite() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
      <div>
        <h3 className="font-heading text-lg font-medium">Write code the job asks for</h3>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          The playground has exercises on rate limiting, caching, retries and latency, checked as
          you go.
        </p>
      </div>
      <Link href="/playground" className={buttonVariants({ size: 'lg' })}>
        Open the playground
        <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
