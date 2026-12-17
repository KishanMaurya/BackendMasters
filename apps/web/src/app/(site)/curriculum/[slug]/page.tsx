import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { moduleLabel, type CurriculumLesson } from '@backendmasters/shared';
import { DifficultyBadge } from '@/components/catalog/difficulty-badge';
import { CATEGORY_ILLUSTRATIONS } from '@/components/illustrations';
import { LessonDone } from '@/features/curriculum/components/lesson-done';
import { moduleHref, topicLinks } from '@/features/curriculum/curriculum';
import { getCurriculum, getCurriculumModule } from '@/features/curriculum/queries';
import { LessonsProgress } from '@/features/progress/components/track-progress';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

/** Blocking, like article pages. See docs/ARCHITECTURE.md §6. */
export const instant = false;

/** Cache Components needs at least one param to validate the route at build time. */
const BUILD_PLACEHOLDER = '__placeholder__';

export async function generateStaticParams() {
  const modules = (await getCurriculum()) ?? [];
  const open = modules.filter((unit) => unit.lessons.length > 0);
  return open.length > 0
    ? open.map((unit) => ({ slug: unit.slug }))
    : [{ slug: BUILD_PLACEHOLDER }];
}

export async function generateMetadata({
  params,
}: PageProps<'/curriculum/[slug]'>): Promise<Metadata> {
  const unit = await getCurriculumModule((await params).slug);
  if (!unit) return {};
  return pageMetadata({
    title: `${unit.title}: ${moduleLabel(unit.number)}`,
    description: unit.description,
    path: moduleHref(unit.slug),
  });
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    // The label comes first for screen readers; the number shows above it.
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-3xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}

function Lesson({ lesson, number }: { lesson: CurriculumLesson; number: number }) {
  const topics = topicLinks(lesson.slug, lesson.topics);
  return (
    <li className="rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs text-muted-foreground">Lesson {number}</p>
        <LessonDone slug={lesson.slug} />
      </div>
      <h3 className="mt-1 text-xl font-medium tracking-tight">
        <Link
          href={`/articles/${lesson.slug}`}
          className="underline-offset-4 hover:text-primary hover:underline"
        >
          {lesson.title}
        </Link>
      </h3>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>
          {lesson.readingTimeMinutes} min · {topics.length} topic{topics.length === 1 ? '' : 's'}
        </span>
        {lesson.difficulty && <DifficultyBadge difficulty={lesson.difficulty} />}
      </div>
      {lesson.description && (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{lesson.description}</p>
      )}
      {topics.length > 0 && (
        <ol className="mt-4 grid gap-1 border-t pt-4 text-sm sm:grid-cols-2">
          {topics.map((topic, index) => (
            <li key={topic.href}>
              <Link
                href={topic.href}
                className="flex gap-3 rounded-md px-2 py-1.5 hover:bg-muted hover:text-foreground"
              >
                <span className="w-5 shrink-0 font-mono text-xs leading-5 text-muted-foreground">
                  {index + 1}
                </span>
                <span>{topic.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

export default async function CurriculumModulePage({ params }: PageProps<'/curriculum/[slug]'>) {
  const unit = await getCurriculumModule((await params).slug);
  // A unit with no lessons yet is listed as coming soon, with no page of its own.
  if (!unit || unit.lessons.length === 0) notFound();

  const Illustration = CATEGORY_ILLUSTRATIONS[unit.categorySlug];
  const slugs = unit.lessons.map((lesson) => lesson.slug);

  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: 'Curriculum', path: '/curriculum' },
          { name: unit.title, path: moduleHref(unit.slug) },
        ])}
      />
      <header className="border-b">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
                <li>
                  <Link href="/curriculum" className="hover:text-foreground">
                    Curriculum
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li aria-current="page" className="text-primary">
                  {moduleLabel(unit.number)}
                </li>
              </ol>
            </nav>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{unit.title}</h1>
            <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {unit.description}
            </p>
            <dl className="flex gap-10">
              <Stat value={unit.lessons.length} label="Lessons" />
              <Stat value={unit.topicCount} label="Topics" />
              <Stat value={unit.minutes} label="Minutes" />
            </dl>
            <LessonsProgress slugs={slugs} className="max-w-sm" />
          </div>
          <div className="mx-auto w-full max-w-64 md:max-w-xs">
            <Illustration live title={`${unit.title} illustration`} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-12 px-4 py-14 sm:px-6">
        <section aria-labelledby="lessons" className="space-y-5">
          <h2 id="lessons" className="text-2xl font-semibold tracking-tight">
            Lessons
          </h2>
          <ol className="space-y-4">
            {unit.lessons.map((lesson, index) => (
              <Lesson key={lesson.slug} lesson={lesson} number={index + 1} />
            ))}
          </ol>
        </section>

        {(unit.previous || unit.next) && (
          <nav aria-label="Other modules" className="grid gap-4 border-t pt-8 sm:grid-cols-2">
            {unit.previous ? (
              <Link
                href={moduleHref(unit.previous.slug)}
                className="group rounded-xl border p-4 hover:border-foreground/30"
              >
                <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                  <ArrowLeft aria-hidden className="size-3.5" />
                  Previous · {moduleLabel(unit.previous.number)}
                </span>
                <span className="mt-1 block font-medium group-hover:text-primary">
                  {unit.previous.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {unit.next && (
              <Link
                href={moduleHref(unit.next.slug)}
                className="group rounded-xl border p-4 text-right hover:border-foreground/30"
              >
                <span className="flex items-center justify-end gap-1.5 font-mono text-xs text-muted-foreground">
                  Next · {moduleLabel(unit.next.number)}
                  <ArrowRight aria-hidden className="size-3.5" />
                </span>
                <span className="mt-1 block font-medium group-hover:text-primary">
                  {unit.next.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
