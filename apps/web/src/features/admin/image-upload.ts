import { IMAGE_CONTENT_TYPES, MAX_IMAGE_BYTES } from '@backendmasters/shared';
import { finishImageUpload, startImageUpload } from './actions';

export type ImageUploadOutcome = { ok: true; url: string } | { ok: false; error: string };

const SEND_TIMEOUT_MS = 60_000;
/** Uploads get random names and never change, so they can be cached for a year. */
const CACHE_FOR_A_YEAR = 'max-age=31536000';

/**
 * Uploads an image in three steps: get a one-time link, send the file straight to storage, then
 * have the API check it. Neither the website's nor the API's servers handle the file itself,
 * so the 5 MB limit holds on hosts that accept only a few MB per request.
 */
export async function uploadImageFile(file: File): Promise<ImageUploadOutcome> {
  if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, error: 'Only PNG, JPEG and WebP images are accepted.' };
  }
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: 'Images can be up to 5 MB.' };

  const ticket = await startImageUpload(file.type);
  if (!ticket.ok) return { ok: false, error: ticket.error };

  try {
    const sent = await fetch(ticket.data.uploadUrl, {
      method: 'PUT',
      body: file,
      headers: {
        'content-type': file.type,
        'cache-control': CACHE_FOR_A_YEAR,
        'x-upsert': 'false',
      },
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!sent.ok) return { ok: false, error: 'The image could not be uploaded.' };
  } catch {
    return { ok: false, error: 'The image could not be uploaded. Check your connection.' };
  }

  const finished = await finishImageUpload(ticket.data.path);
  return finished.ok ? { ok: true, url: finished.data.url } : { ok: false, error: finished.error };
}
