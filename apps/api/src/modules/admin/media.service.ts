import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import {
  MAX_IMAGE_BYTES,
  type ImageContentType,
  type ImageUploadTicket,
  type UploadedImage,
} from '@backendmasters/shared';
import type { AdminContext } from '../../common/auth/admin.guard.js';
import { writeFailure } from '../../common/http/database-error.js';
import { SupabaseService } from '../../supabase/supabase.service.js';

export const IMAGE_BUCKET = 'article-covers';

const EXTENSIONS: Record<ImageContentType, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/** Only paths this service hands out: a year, a random id and a known extension. */
export const UPLOAD_PATH =
  /^\d{4}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;

const NOT_AN_IMAGE = 'Only PNG, JPEG and WebP images are accepted';

export interface ImageType {
  extension: string;
  contentType: ImageContentType;
}

/**
 * Identifies an image from its first bytes. The name and type a client sends are ignored,
 * because they can claim anything. SVG is never accepted: it can carry scripts.
 */
export function detectImageType(file: Uint8Array): ImageType | null {
  const startsWith = (bytes: number[], offset = 0) =>
    bytes.every((byte, index) => file[offset + index] === byte);

  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { extension: 'png', contentType: 'image/png' };
  }
  if (startsWith([0xff, 0xd8, 0xff])) return { extension: 'jpg', contentType: 'image/jpeg' };
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return { extension: 'webp', contentType: 'image/webp' };
  }
  return null;
}

/**
 * Images go straight from the admin's browser to Supabase Storage, in two steps:
 * `startUpload` hands out a one-time link for a random path, then `finishUpload` checks what
 * arrived and deletes it if it isn't a real image of the type it claimed. The bucket itself
 * refuses other types and anything over 5 MB.
 */
@Injectable()
export class MediaService {
  constructor(private readonly supabase: SupabaseService) {}

  async startUpload(
    admin: AdminContext,
    contentType: ImageContentType,
  ): Promise<ImageUploadTicket> {
    // A random name, so uploads can be cached forever and can't overwrite one another.
    const path = `${new Date().getUTCFullYear()}/${randomUUID()}.${EXTENSIONS[contentType]}`;
    const { data, error } = await this.storage(admin).createSignedUploadUrl(path);
    if (error || !data) {
      throw writeFailure('Preparing an image upload', { message: error?.message ?? 'no link' });
    }
    return { path, uploadUrl: data.signedUrl };
  }

  async finishUpload(admin: AdminContext, path: string): Promise<UploadedImage> {
    if (!UPLOAD_PATH.test(path)) throw new BadRequestException('Unknown upload');
    const storage = this.storage(admin);

    const { data: file, error } = await storage.download(path);
    if (error || !file) throw new BadRequestException('The image did not finish uploading');

    const claimed = Object.entries(EXTENSIONS).find(([, ext]) => path.endsWith(`.${ext}`))?.[0];
    const detected = detectImageType(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
    // The stored type is what readers' browsers are told, so it must match the bytes too.
    const genuine =
      detected?.contentType === claimed && file.type === claimed && file.size <= MAX_IMAGE_BYTES;
    if (!genuine) {
      await storage.remove([path]);
      throw new BadRequestException(NOT_AN_IMAGE);
    }
    return { url: storage.getPublicUrl(path).data.publicUrl };
  }

  /** As the admin, so storage's own policies apply. */
  private storage(admin: AdminContext) {
    return this.supabase.clientForUser(admin.accessToken).storage.from(IMAGE_BUCKET);
  }
}
