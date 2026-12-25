/** Kept apart from the terms, so the page's search doesn't bring all of them into its JavaScript. */

/** "Blue-green" and "blue green" should find each other, as should "N+1" and "n+1". */
export function searchable(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[-–/\s]+/g, ' ')
    .trim();
}

/** Whether every word of the query is somewhere in the text, in any order. */
export function matchesQuery(text: string, query: string): boolean {
  return searchable(query)
    .split(' ')
    .every((word) => text.includes(word));
}
