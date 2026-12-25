import type { CategorySlug, ContentKind } from '@backendmasters/shared';
import { completedInTrack, type Progress } from '../progress/progress';
import { hasStudied, type Study } from '../practice/study';
import { doneAmong, type Library } from './library';
import type { LessonOutline, RoadmapOutline } from './next-up';

/** What's published, worked out on the server and sent to the My learning page. */
export interface Outline {
  /** Null when it couldn't be checked. */
  totals: Record<ContentKind, number> | null;
  tracks: { slug: CategorySlug; name: string; href: string; total: number }[];
  roadmaps: RoadmapOutline[];
  modules: LessonOutline[];
  /** Lab challenges and playground exercises. */
  practiceKeys: string[];
}

export function completedOfKind(progress: Progress, kind: ContentKind): number {
  return Object.keys(progress.items).filter((key) => key.startsWith(`${kind}:`)).length;
}

/** Whether there's anything to show yet. */
export function isNewReader(progress: Progress, library: Library, study: Study): boolean {
  return (
    !hasStudied(study) &&
    Object.keys(progress.items).length === 0 &&
    Object.keys(library.done).length === 0 &&
    library.saved.length === 0 &&
    library.recent.length === 0 &&
    library.roadmap === null
  );
}

/** The followed roadmap first, then any others with steps done. */
export function startedRoadmaps(library: Library, roadmaps: readonly RoadmapOutline[]) {
  return roadmaps
    .map((roadmap) => ({
      ...roadmap,
      following: roadmap.slug === library.roadmap,
      done: doneAmong(
        library,
        roadmap.steps.map(({ key }) => key),
      ),
    }))
    .filter(({ following, done }) => following || done > 0)
    .sort((a, b) => Number(b.following) - Number(a.following) || b.done - a.done);
}

/** Tracks with something finished in them. */
export function startedTracks(progress: Progress, tracks: Outline['tracks']) {
  return tracks
    .map((track) => ({ ...track, done: completedInTrack(progress, track.slug, track.total) }))
    .filter(({ done }) => done > 0);
}
