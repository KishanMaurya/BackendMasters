import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';

/** Leads from reading about a system to building one. */
export function LabInvite() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
      <div>
        <h3 className="font-heading text-lg font-medium">Now build one yourself</h3>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          In the lab you connect the components, choose how many to run, and find out how much
          traffic your design takes before it breaks.
        </p>
      </div>
      <Link href="/lab" className={buttonVariants({ size: 'lg' })}>
        Open the lab
        <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
