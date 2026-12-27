import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  formatScreenshotFilename,
  extractImageFileFromClipboardData,
  pngBytesToImageFile,
  readClipboardImageFromSystem,
  buildDefaultSaveFilename,
} from '../utils/clipboard';

describe('Clipboard Utilities', () => {
  const fixedDate = new Date(2026, 11, 27, 10, 45, 9); // 2026-12-27 10:45:09 local

  afterEach(() => {
    delete (window as any).electronAPI;
    vi.restoreAllMocks();
  });

  it('formats timestamped screenshot filename correctly', () => {
    expect(formatScreenshotFilename(fixedDate)).toBe('screenshot_20261227_104509.png');
    expect(formatScreenshotFilename(fixedDate, 'jpg')).toBe('screenshot_20261227_104509.jpg');
  });

  it('extracts PNG image file from clipboardData.items', () => {
    const rawBlob = new File(['png-binary'], 'image.png', { type: 'image/png' });
    const mockClipboardData = {
      items: [
        {
          kind: 'string',
          type: 'text/plain',
          getAsFile: () => null,
        },
        {
          kind: 'file',
          type: 'image/png',
          getAsFile: () => rawBlob,
        },
      ],
      files: [],
    } as unknown as DataTransfer;

    const extracted = extractImageFileFromClipboardData(mockClipboardData, fixedDate);
    expect(extracted).not.toBeNull();
    expect(extracted?.name).toBe('screenshot_20261227_104509.png');
    expect(extracted?.type).toBe('image/png');
  });

  it('extracts JPEG image file and preserves jpg extension', () => {
    const rawJpg = new File(['jpg-binary'], 'clip.jpeg', { type: 'image/jpeg' });
    const mockClipboardData = {
      items: [
        {
          kind: 'file',
          type: 'image/jpeg',
          getAsFile: () => rawJpg,
        },
      ],
      files: [],
    } as unknown as DataTransfer;

    const extracted = extractImageFileFromClipboardData(mockClipboardData, fixedDate);
    expect(extracted).not.toBeNull();
    expect(extracted?.name).toBe('screenshot_20261227_104509.jpg');
    expect(extracted?.type).toBe('image/jpeg');
  });

  it('falls back to clipboardData.files when items is empty', () => {
    const rawWebp = new File(['webp-binary'], 'clip.webp', { type: 'image/webp' });
    const mockClipboardData = {
      items: [],
      files: [rawWebp],
    } as unknown as DataTransfer;

    const extracted = extractImageFileFromClipboardData(mockClipboardData, fixedDate);
    expect(extracted).not.toBeNull();
    expect(extracted?.name).toBe('screenshot_20261227_104509.webp');
  });

  it('returns null when clipboardData has no images or is null', () => {
    expect(extractImageFileFromClipboardData(null, fixedDate)).toBeNull();
    expect(extractImageFileFromClipboardData(undefined, fixedDate)).toBeNull();

    const textOnly = {
      items: [{ kind: 'string', type: 'text/plain', getAsFile: () => null }],
      files: [new File(['hello'], 'note.txt', { type: 'text/plain' })],
    } as unknown as DataTransfer;
    expect(extractImageFileFromClipboardData(textOnly, fixedDate)).toBeNull();
  });

  it('converts raw PNG bytes into a File object', () => {
    const bytes = new Uint8Array([137, 80, 78, 71]);
    const file = pngBytesToImageFile(bytes, fixedDate);
    expect(file).not.toBeNull();
    expect(file?.name).toBe('screenshot_20261227_104509.png');
    expect(file?.type).toBe('image/png');
    expect(file?.size).toBe(4);

    expect(pngBytesToImageFile(new Uint8Array([]), fixedDate)).toBeNull();
    expect(pngBytesToImageFile(null, fixedDate)).toBeNull();
  });

  it('reads clipboard image via Electron IPC when available', async () => {
    const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    (window as any).electronAPI = {
      readClipboardImage: vi.fn().mockResolvedValue(fakePng),
    };

    const file = await readClipboardImageFromSystem(fixedDate);
    expect((window as any).electronAPI.readClipboardImage).toHaveBeenCalledTimes(1);
    expect(file).not.toBeNull();
    expect(file?.name).toBe('screenshot_20261227_104509.png');
    expect(file?.size).toBe(8);
  });

  it('returns null when Electron IPC returns empty clipboard', async () => {
    (window as any).electronAPI = {
      readClipboardImage: vi.fn().mockResolvedValue(null),
    };

    const file = await readClipboardImageFromSystem(fixedDate);
    expect(file).toBeNull();
  });

  it('falls back to navigator.clipboard.read when Electron IPC is unavailable', async () => {
    const blob = new Blob(['browser-png'], { type: 'image/png' });
    const mockClipboard = {
      read: vi.fn().mockResolvedValue([
        {
          types: ['text/plain', 'image/png'],
          getType: vi.fn().mockResolvedValue(blob),
        },
      ]),
    };
    Object.defineProperty(navigator, 'clipboard', {
      value: mockClipboard,
      configurable: true,
    });

    const file = await readClipboardImageFromSystem(fixedDate);
    expect(mockClipboard.read).toHaveBeenCalledTimes(1);
    expect(file).not.toBeNull();
    expect(file?.name).toBe('screenshot_20261227_104509.png');
  });

  it('returns null gracefully if navigator.clipboard.read throws', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        read: vi.fn().mockRejectedValue(new Error('Permission denied')),
      },
      configurable: true,
    });

    const file = await readClipboardImageFromSystem(fixedDate);
    expect(file).toBeNull();
  });

  it('builds intuitive default save filenames', () => {
    // Unsaved pasted screenshot keeps clean name whether edited or raw
    expect(buildDefaultSaveFilename('screenshot_20261227_104509.png', false, true)).toBe(
      'screenshot_20261227_104509.png'
    );
    expect(buildDefaultSaveFilename('screenshot_20261227_104509.png', true, true)).toBe(
      'screenshot_20261227_104509.png'
    );

    // Existing file on disk gets _edited suffix when modified, keeps clean name when unmodified
    expect(buildDefaultSaveFilename('document.pdf', true, false)).toBe('document_edited.png');
    expect(buildDefaultSaveFilename('photo.jpg', true, false)).toBe('photo_edited.png');
    expect(buildDefaultSaveFilename('photo.jpg', false, false)).toBe('photo.png');
  });
});
