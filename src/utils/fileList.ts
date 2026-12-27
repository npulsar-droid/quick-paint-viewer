import { FileItem } from '../types';

export const SUPPORTED_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'svg',
  'bmp',
  'pdf',
]);

export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  if (parts.length <= 1) return '';
  return (parts.pop() || '').toLowerCase();
}

export function isSupportedFile(filename: string): boolean {
  // Ignore macOS hidden files and AppleDouble resource forks
  if (filename.startsWith('.') || filename.startsWith('._')) {
    return false;
  }
  const ext = getFileExtension(filename);
  return SUPPORTED_EXTENSIONS.has(ext);
}


export function filterSupportedFiles<T extends { name: string }>(files: T[]): T[] {
  return files.filter(f => isSupportedFile(f.name));
}

export function sortFileItems(files: FileItem[]): FileItem[] {
  return [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );
}

export function getNextIndex(currentIndex: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return (currentIndex + 1) % totalCount;
}

export function getPrevIndex(currentIndex: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return (currentIndex - 1 + totalCount) % totalCount;
}

export function resolveEntryPath(rootPath: string, rootEntryName: string, entryFullPath: string): string {
  if (!rootPath) return '';
  const cleanRoot = rootPath.replace(/\/$/, '');
  const cleanEntryName = rootEntryName.replace(/^\/|\/$/g, '');

  if (cleanEntryName && (entryFullPath.startsWith('/' + cleanEntryName + '/') || entryFullPath === '/' + cleanEntryName)) {
    const parentDir = cleanRoot.endsWith('/' + cleanEntryName)
      ? cleanRoot.slice(0, -cleanEntryName.length).replace(/\/$/, '')
      : cleanRoot;
    return parentDir + entryFullPath;
  }

  return cleanRoot + (entryFullPath.startsWith('/') ? entryFullPath : '/' + entryFullPath);
}

// Recursively traverse FileSystemEntry (folders and files)
export async function scanDroppedItems(dataTransfer: DataTransfer): Promise<File[]> {
  const files: File[] = [];

  const getPathForFile = (file: any): string => {
    if (!file) return '';
    if (typeof window !== 'undefined' && (window as any).electronAPI?.getPathForFile) {
      try {
        const p = (window as any).electronAPI.getPathForFile(file);
        if (p) return p;
      } catch (_) {}
    }
    return file.path || '';
  };

  // Check if items and webkitGetAsEntry are available
  if (dataTransfer.items && dataTransfer.items.length > 0) {
    const queue: { entry: any; rootPath: string; rootEntryName: string }[] = [];
    for (let i = 0; i < dataTransfer.items.length; i++) {
      const item = dataTransfer.items[i];
      if (item.kind === 'file') {
        const rawFile = dataTransfer.files && dataTransfer.files[i]
          ? dataTransfer.files[i]
          : (typeof item.getAsFile === 'function' ? item.getAsFile() : null);
        const rootPath = getPathForFile(rawFile);
        const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;

        if (entry) {
          queue.push({ entry, rootPath, rootEntryName: entry.name || '' });
        } else if (rawFile) {
          if (rootPath) {
            try {
              Object.defineProperty(rawFile, 'path', { value: rootPath, configurable: true, writable: true });
            } catch (_) {
              (rawFile as any).path = rootPath;
            }
          }
          files.push(rawFile);
        }
      }
    }

    const processEntry = async (entry: any, rootPath: string, rootEntryName: string): Promise<void> => {
      if (entry.isFile) {
        return new Promise<void>((resolve) => {
          entry.file((file: File) => {
            const resolvedPath = resolveEntryPath(rootPath, rootEntryName, entry.fullPath || ('/' + entry.name));
            if (resolvedPath) {
              try {
                Object.defineProperty(file, 'path', { value: resolvedPath, configurable: true, writable: true });
              } catch (_) {
                (file as any).path = resolvedPath;
              }
            }
            files.push(file);
            resolve();
          }, () => resolve());
        });
      } else if (entry.isDirectory) {
        const dirReader = entry.createReader();
        const readEntries = async (): Promise<void> => {
          return new Promise<void>((resolve) => {
            dirReader.readEntries(async (entries: any[]) => {
              if (!entries || entries.length === 0) {
                resolve();
              } else {
                for (const subEntry of entries) {
                  await processEntry(subEntry, rootPath, rootEntryName);
                }
                // Read next batch (browsers often paginate in chunks of 100)
                await readEntries();
                resolve();
              }
            }, () => resolve());
          });
        };
        await readEntries();
      }
    };

    for (const item of queue) {
      await processEntry(item.entry, item.rootPath, item.rootEntryName);
    }

    if (files.length > 0) {
      return files;
    }
  }

  // Fallback to standard dataTransfer.files
  if (dataTransfer.files && dataTransfer.files.length > 0) {
    const list = Array.from(dataTransfer.files);
    for (const file of list) {
      const p = getPathForFile(file);
      if (p) {
        try {
          Object.defineProperty(file, 'path', { value: p, configurable: true, writable: true });
        } catch (_) {
          (file as any).path = p;
        }
      }
    }
    return list;
  }

  return [];
}

