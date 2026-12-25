import { contentPath, type CurriculumModuleSummary } from '@backendmasters/shared';
import { isComplete, type Progress } from '../progress/progress';
import type { Library } from './library';

/** A roadmap as the browser needs it: its steps in order, and where each can be learned. */
export interface RoadmapOutline {
  slug: string;
  name: string;
  steps: { key: string; title: string; href: string | null }[];
}

export type LessonOutline = Pick<CurriculumModuleSummary, 'slug' | 'title' | 'lessons'>;

export interface Suggestion {
  reason: string;
  title: string;
  href: string;
}

const MAX_SUGGESTIONS = 3;

/** The lesson after the last one finished, or the first one still to do. */
function nextLesson(progress: Progress, modules: readonly LessonOutline[]) {
  const lessons = modules.flatMap(({ title, lessons: list }) =>
    list.map((lesson) => ({ ...lesson, module: title })),
  );
  const finishedAt = ({ slug }: { slug: string }) => progress.items[`article:${slug}`]?.at ?? '';
  const latest = lessons.reduce(
    (best, lesson, index) =>
      finishedAt(lesson) > (best === -1 ? '' : finishedAt(lessons[best] ?? lesson)) ? index : best,
    -1,
  );
  const unfinished = (lesson: { slug: string }) => !isComplete(progress, 'article', lesson.slug);
  return lessons.slice(latest + 1).find(unfinished) ?? lessons.find(unfinished);
}

/** What to do next: finish what's open, then the roadmap, then the curriculum. */
export function nextUp(
  progress: Progress,
  library: Library,
  roadmaps: readonly RoadmapOutline[],
  modules: readonly LessonOutline[],
): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const add = (suggestion: Suggestion) => {
    if (!suggestions.some(({ href }) => href === suggestion.href)) suggestions.push(suggestion);
  };

  const open = library.recent.find(({ kind, slug }) => !isComplete(progress, kind, slug));
  if (open) {
    add({
      reason: 'Pick up where you left off',
      title: open.title,
      href: contentPath(open.kind, open.slug),
    });
  }

  const roadmap = roadmaps.find(({ slug }) => slug === library.roadmap);
  const left = roadmap?.steps.filter(({ key }) => !(key in library.done)) ?? [];
  // A step with a lesson beats an earlier one with nothing to open.
  const step = left.find(({ href }) => href !== null);
  if (roadmap && step?.href) {
    add({ reason: `Next on ${roadmap.name}`, title: step.title, href: step.href });
  }

  const lesson = nextLesson(progress, modules);
  if (lesson) {
    add({
      reason: `Curriculum: ${lesson.module}`,
      title: lesson.title,
      href: contentPath('article', lesson.slug),
    });
  }
  return suggestions.slice(0, MAX_SUGGESTIONS);
}
