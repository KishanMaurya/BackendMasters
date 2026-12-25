import { CHALLENGES } from './challenges';
import { parseDesign, type Design } from './design';

/**
 * A reader's designs, kept in their browser. The shape is versioned so it can later be merged
 * into an account without guessing.
 */

export interface SavedDesign {
  id: string;
  name: string;
  challenge: string;
  design: Design;
}

export interface LabStorage {
  v: 1;
  /** Work in progress on each challenge. */
  drafts: Record<string, Design>;
  saved: SavedDesign[];
}

export const LAB_STORAGE_KEY = 'bm-lab';
export const EMPTY_LAB: LabStorage = { v: 1, drafts: {}, saved: [] };
export const MAX_SAVED = 20;
export const MAX_NAME_LENGTH = 60;

const isChallenge = (id: unknown): id is string =>
  CHALLENGES.some((challenge) => challenge.id === id);

function parseSaved(value: unknown): SavedDesign | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, name, challenge, design } = value as Record<string, unknown>;
  if (typeof id !== 'string' || typeof name !== 'string' || !isChallenge(challenge)) return null;
  const parsed = parseDesign(design);
  return parsed && { id, name: name.slice(0, MAX_NAME_LENGTH), challenge, design: parsed };
}

/** Reads stored designs, dropping anything malformed rather than failing. */
export function parseLab(raw: string | null): LabStorage {
  if (!raw) return EMPTY_LAB;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return EMPTY_LAB;
    const { v, drafts, saved } = value as Record<string, unknown>;
    if (v !== 1) return EMPTY_LAB;
    const lab: LabStorage = { v: 1, drafts: {}, saved: [] };
    if (typeof drafts === 'object' && drafts !== null) {
      for (const [challenge, draft] of Object.entries(drafts)) {
        const design = isChallenge(challenge) ? parseDesign(draft) : null;
        if (design) lab.drafts[challenge] = design;
      }
    }
    if (Array.isArray(saved)) {
      lab.saved = saved
        .map(parseSaved)
        .filter((item) => item !== null)
        .slice(0, MAX_SAVED);
    }
    return lab;
  } catch {
    return EMPTY_LAB;
  }
}

/** A null design forgets the draft, which puts the challenge back to its start. */
export function withDraft(lab: LabStorage, challenge: string, design: Design | null): LabStorage {
  const drafts = { ...lab.drafts };
  if (design) drafts[challenge] = design;
  else delete drafts[challenge];
  return { ...lab, drafts };
}

/** Newest first. Saving under a name already used replaces that design. */
export function withSaved(lab: LabStorage, item: SavedDesign): LabStorage {
  const others = lab.saved.filter(({ name }) => name !== item.name);
  return { ...lab, saved: [item, ...others].slice(0, MAX_SAVED) };
}

export function withoutSaved(lab: LabStorage, id: string): LabStorage {
  return { ...lab, saved: lab.saved.filter((item) => item.id !== id) };
}
