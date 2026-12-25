import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export interface LinkRow {
  href: string;
  title: string;
  detail: string;
}

/** A boxed list of places to go, each with a line about it. */
export function LinkRows({ rows }: { rows: readonly LinkRow[] }) {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {rows.map(({ href, title, detail }) => (
        <li key={href}>
          <Link
            href={href}
            className="group/row flex items-center justify-between gap-4 p-4 transition-colors duration-(--motion-fast) hover:bg-muted/50"
          >
            <span className="min-w-0">
              <span className="block font-medium">{title}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
            </span>
            <ArrowRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground transition-[transform,color] duration-(--motion-base) ease-(--ease-out) group-hover/row:translate-x-1 group-hover/row:text-primary"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
