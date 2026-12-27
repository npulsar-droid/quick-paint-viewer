function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function mimeToExtension(mime: string): string {
  const normalized = mime.toLowerCase();
  if (normalized === 'image/jpeg' || normalized === 'image/jpg') return 'jpg';
  if (normalized === 'image/webp') return 'webp';
  if (normalized === 'image/gif') return 'gif';
  return 'png';
}

export function formatScreenshotFilename(now: Date = new Date(), ext: string = 'png'): string {
  const cleanExt = ext.replace(/^\./, '') || 'png';
  const yyyy = now.getFullYear();
  const mm = pad2(now.getMonth() + 1);
  const dd = pad2(now.getDate());
  const hh = pad2(now.getHours());
  const min = pad2(now.getMinutes());
  const ss = pad2(now.getSeconds());
  return `screenshot_${yyyy}${mm}${dd}_${hh}${min}${ss}.${cleanExt}`;
}

export function extractImageFileFromClipboardData(
  clipboardData: DataTransfer | null | undefined,
  now: Date = new Date()
): File | null {
  if (!clipboardData) return null;

  if (clipboardData.items && clipboardData.items.length > 0) {
    for (let i = 0; i < clipboardData.items.length; i++) {
      const item = clipboardData.items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const rawFile = item.getAsFile();
        if (rawFile) {
          const mime = rawFile.type || item.type || 'image/png';
          const ext = mimeToExtension(mime);
          return new File([rawFile], formatScreenshotFilename(now, ext), {
            type: mime,
            lastModified: now.getTime(),
          });
        }
      }
    }
  }

  if (clipboardData.files && clipboardData.files.length > 0) {
    for (let i = 0; i < clipboardData.files.length; i++) {
      const file = clipboardData.files[i];
      if (file.type && file.type.startsWith('image/')) {
        const ext = mimeToExtension(file.type);
        return new File([file], formatScreenshotFilename(now, ext), {
          type: file.type,
          lastModified: now.getTime(),
        });
      }
    }
  }

  return null;
}

export function pngBytesToImageFile(
  bytes: Uint8Array | ArrayBuffer | null | undefined,
  now: Date = new Date()
): File | null {
  if (!bytes) return null;
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (view.byteLength === 0) return null;

  const copy = new Uint8Array(view.byteLength);
  copy.set(view);

  return new File([copy], formatScreenshotFilename(now, 'png'), {
    type: 'image/png',
    lastModified: now.getTime(),
  });
}

export async function readClipboardImageFromSystem(now: Date = new Date()): Promise<File | null> {
  if (typeof window !== 'undefined' && (window as any).electronAPI?.readClipboardImage) {
    try {
      const raw = await (window as any).electronAPI.readClipboardImage();
      return pngBytesToImageFile(raw, now);
    } catch {
      return null;
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.read) {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find(t => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const ext = mimeToExtension(imgType);
          return new File([blob], formatScreenshotFilename(now, ext), {
            type: imgType,
            lastModified: now.getTime(),
          });
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function buildDefaultSaveFilename(
  originalName: string,
  hasEdits: boolean,
  isClipboard: boolean = false
): string {
  const dotIdx = originalName.lastIndexOf('.');
  const baseName = dotIdx > 0 ? originalName.substring(0, dotIdx) : originalName;

  if (isClipboard || !hasEdits) {
    return `${baseName}.png`;
  }
  return `${baseName}_edited.png`;
}
