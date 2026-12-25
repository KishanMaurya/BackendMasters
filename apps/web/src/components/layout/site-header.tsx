import { BookMarked } from 'lucide-react';
import Link from 'next/link';
import { SearchTrigger } from '@/features/search/components/search-trigger';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { NavLinks } from './nav-links';
import { ThemeToggle } from './theme-toggle';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 xl:gap-6">
        <Logo />
        <nav aria-label="Primary" className="hidden self-stretch lg:flex">
          <NavLinks />
        </nav>
        <div className="flex items-center gap-1">
          <SearchTrigger />
          <Link
            href="/my-learning"
            aria-label="My learning"
            title="My learning"
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors duration-(--motion-fast) hover:bg-muted hover:text-foreground"
          >
            <BookMarked aria-hidden className="size-[1.05rem]" />
          </Link>
          <ThemeToggle />
          <div className="lg:hidden">
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
