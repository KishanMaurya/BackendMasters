import { MAX_IMAGE_BYTES } from '@backendmasters/shared';
import { finishImageUpload, startImageUpload } from './actions';
import { uploadImageFile } from './image-upload';

vi.mock('./actions', () => ({
  startImageUpload: vi.fn(),
  finishImageUpload: vi.fn(),
}));

const start = vi.mocked(startImageUpload);
const finish = vi.mocked(finishImageUpload);
const PNG = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'a.png', { type: 'image/png' });

describe('uploadImageFile', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    start.mockResolvedValue({
      ok: true,
      data: { path: '2026/x.png', uploadUrl: 'https://storage.test/upload?token=t' },
    });
    finish.mockResolvedValue({ ok: true, data: { url: 'https://cdn.test/2026/x.png' } });
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('sends the file straight to storage, then has it checked', async () => {
    expect(await uploadImageFile(PNG)).toEqual({ ok: true, url: 'https://cdn.test/2026/x.png' });
    expect(start).toHaveBeenCalledWith('image/png');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://storage.test/upload?token=t',
      expect.objectContaining({
        method: 'PUT',
        body: PNG,
        headers: expect.objectContaining({ 'content-type': 'image/png', 'x-upsert': 'false' }),
      }),
    );
    expect(finish).toHaveBeenCalledWith('2026/x.png');
  });

  it('refuses other types and large files before asking for a link', async () => {
    const svg = new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' });
    const big = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'big.png', { type: 'image/png' });
    expect((await uploadImageFile(svg)).ok).toBe(false);
    expect(await uploadImageFile(big)).toEqual({ ok: false, error: 'Images can be up to 5 MB.' });
    expect(start).not.toHaveBeenCalled();
  });

  it('reports a failed send without finishing', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 400 }));
    expect((await uploadImageFile(PNG)).ok).toBe(false);
    fetchMock.mockRejectedValue(new TypeError('offline'));
    expect(await uploadImageFile(PNG)).toEqual({
      ok: false,
      error: 'The image could not be uploaded. Check your connection.',
    });
    expect(finish).not.toHaveBeenCalled();
  });

  it("passes on the API's verdict", async () => {
    finish.mockResolvedValue({ ok: false, error: 'Only PNG, JPEG and WebP images are accepted' });
    expect(await uploadImageFile(PNG)).toEqual({
      ok: false,
      error: 'Only PNG, JPEG and WebP images are accepted',
    });
  });
});
