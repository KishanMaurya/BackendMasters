import { BadRequestException } from '@nestjs/common';
import type { AdminContext } from '../../common/auth/admin.guard.js';
import type { SupabaseService } from '../../supabase/supabase.service.js';
import { detectImageType, MediaService, UPLOAD_PATH } from './media.service.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0, 0, 0, 0]),
  Buffer.from('WEBPVP8 '),
]);
const ADMIN: AdminContext = { id: 'admin', accessToken: 'token' };

describe('detectImageType', () => {
  it('recognizes the accepted formats', () => {
    expect(detectImageType(PNG)?.contentType).toBe('image/png');
    expect(detectImageType(JPEG)?.contentType).toBe('image/jpeg');
    expect(detectImageType(WEBP)?.contentType).toBe('image/webp');
  });

  it.each([
    ['SVG', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
    ['HTML', '<html><script>alert(1)</script></html>'],
    ['WAV, which is also RIFF', 'RIFF\0\0\0\0WAVEfmt '],
    ['an empty file', ''],
  ])('rejects %s', (_, content) => {
    expect(detectImageType(Buffer.from(content))).toBeNull();
  });
});

describe('MediaService', () => {
  const PATH = '2026/0b7c3f5e-6a51-4f7e-9a39-3c2f1d4e5a6b.png';

  function setup(stored?: Blob) {
    const storage = {
      createSignedUploadUrl: vi.fn((path: string) =>
        Promise.resolve({
          data: { signedUrl: `https://storage/sign/${path}?token=t` },
          error: null,
        }),
      ),
      download: vi.fn(() =>
        Promise.resolve(
          stored ? { data: stored, error: null } : { data: null, error: { message: 'missing' } },
        ),
      ),
      remove: vi.fn(() => Promise.resolve({ error: null })),
      getPublicUrl: vi.fn((path: string) => ({ data: { publicUrl: `https://cdn/${path}` } })),
    };
    const clientForUser = vi.fn(() => ({ storage: { from: () => storage } }));
    const service = new MediaService({ clientForUser } as unknown as SupabaseService);
    return { service, storage, clientForUser };
  }

  it('hands out a link for a random path, as the admin', async () => {
    const { service, storage, clientForUser } = setup();
    const ticket = await service.startUpload(ADMIN, 'image/webp');

    expect(clientForUser).toHaveBeenCalledWith('token');
    expect(ticket.path).toMatch(UPLOAD_PATH);
    expect(ticket.path).toMatch(/\.webp$/);
    expect(storage.createSignedUploadUrl).toHaveBeenCalledWith(ticket.path);
    expect(ticket.uploadUrl).toBe(`https://storage/sign/${ticket.path}?token=t`);
  });

  it('accepts a real image of the type it claimed', async () => {
    const { service, storage } = setup(new Blob([PNG], { type: 'image/png' }));
    expect(await service.finishUpload(ADMIN, PATH)).toEqual({ url: `https://cdn/${PATH}` });
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it.each([
    ['a disguised file', new Blob(['<svg onload="alert(1)"/>'], { type: 'image/png' })],
    ['a different image type than claimed', new Blob([JPEG], { type: 'image/png' })],
    ['a stored type that differs from the bytes', new Blob([PNG], { type: 'text/html' })],
  ])('deletes %s', async (_, stored) => {
    const { service, storage } = setup(stored);
    await expect(service.finishUpload(ADMIN, PATH)).rejects.toThrow(BadRequestException);
    expect(storage.remove).toHaveBeenCalledWith([PATH]);
  });

  it('refuses paths it never handed out, and uploads that never arrived', async () => {
    const { service, storage } = setup();
    await expect(service.finishUpload(ADMIN, '../../other-bucket/x.png')).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.finishUpload(ADMIN, PATH)).rejects.toThrow(BadRequestException);
    expect(storage.remove).not.toHaveBeenCalled();
  });
});
