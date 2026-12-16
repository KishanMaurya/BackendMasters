export const PRACTICE_STORAGE_KEY = 'bm-practice';
export const PRACTICE_ATTRIBUTE = 'data-practice';
export const PRACTICE_EVENT = 'bm-practice-change';
export const DRAFT_LIMIT = 5000;

/** Where a reader's draft answer to one question is kept, in their browser only. */
export const draftKey = (slug: string) => `bm-draft:${slug}`;

/**
 * Runs before first paint, like the theme script, so a reader in practice mode never sees the
 * answer flash before it's hidden. CSS in article.css does the hiding.
 */
export const PRACTICE_INIT_SCRIPT = `try{if(localStorage.getItem('${PRACTICE_STORAGE_KEY}')==='on')document.documentElement.setAttribute('${PRACTICE_ATTRIBUTE}','')}catch(e){}`;
