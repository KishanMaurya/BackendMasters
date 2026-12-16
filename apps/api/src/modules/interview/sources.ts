import type { QuestionSource } from '@backendmasters/shared';
import type { Json } from '../../supabase/database.types.js';

const WEB_ADDRESS = /^https?:\/\//i;

/**
 * The database already checks the shape of `sources`. This narrows the type, and drops anything
 * that isn't a web address, since each one becomes a link on a public page.
 */
export function toSources(value: Json): QuestionSource[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const { title, url } = item;
    if (typeof title !== 'string' || typeof url !== 'string' || !WEB_ADDRESS.test(url)) return [];
    return [{ title, url }];
  });
}
