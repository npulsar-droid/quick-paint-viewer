import { describe, it, expect } from 'vitest';
import {
  isSupportedFile,
  sortFileItems,
  getNextIndex,
  getPrevIndex,
  filterSupportedFiles,
  scanDroppedItems,
  resolveEntryPath,
} from '../utils/fileList';

import { FileItem } from '../types';

describe('File List Utility', () => {
  it('identifies supported file extensions', () => {
    expect(isSupportedFile('photo.png')).toBe(true);
    expect(isSupportedFile('PHOTO.JPG')).toBe(true);
    expect(isSupportedFile('image.jpeg')).toBe(true);
    expect(isSupportedFile('graphic.webp')).toBe(true);
    expect(isSupportedFile('document.pdf')).toBe(true);
    expect(isSupportedFile('animation.gif')).toBe(true);
    expect(isSupportedFile('vector.svg')).toBe(true);

    expect(isSupportedFile('data.txt')).toBe(false);
    expect(isSupportedFile('archive.zip')).toBe(false);
    expect(isSupportedFile('.DS_Store')).toBe(false);
    expect(isSupportedFile('._document.pdf')).toBe(false);
    expect(isSupportedFile('.hidden.png')).toBe(false);
  });


  it('filters list of files to only supported ones', () => {
    const rawFiles = [
      { name: '1.jpg' },
      { name: '.DS_Store' },
      { name: 'notes.pdf' },
      { name: 'code.ts' },
    ];
    const filtered = filterSupportedFiles(rawFiles);
    expect(filtered).toHaveLength(2);
    expect(filtered.map(f => f.name)).toEqual(['1.jpg', 'notes.pdf']);
  });

  it('sorts files naturally by filename (e.g. img1, img2, img10)', () => {
    const files: FileItem[] = [
      { id: '1', name: 'img10.png', path: '/img10.png', type: 'image', url: '' },
      { id: '2', name: 'img2.png', path: '/img2.png', type: 'image', url: '' },
      { id: '3', name: 'img1.png', path: '/img1.png', type: 'image', url: '' },
      { id: '4', name: 'a.png', path: '/a.png', type: 'image', url: '' },
    ];

    const sorted = sortFileItems(files);
    expect(sorted.map(f => f.name)).toEqual(['a.png', 'img1.png', 'img2.png', 'img10.png']);
    // Immutability check
    expect(files[0].name).toBe('img10.png');
  });

  it('calculates next and previous index with wrap-around', () => {
    const count = 5;

    // Next
    expect(getNextIndex(0, count)).toBe(1);
    expect(getNextIndex(3, count)).toBe(4);
    expect(getNextIndex(4, count)).toBe(0); // wrap to 0

    // Prev
    expect(getPrevIndex(4, count)).toBe(3);
    expect(getPrevIndex(1, count)).toBe(0);
    expect(getPrevIndex(0, count)).toBe(4); // wrap to 4
  });

  it('handles empty or single item list gracefully', () => {
    expect(getNextIndex(0, 0)).toBe(0);
    expect(getPrevIndex(0, 0)).toBe(0);
    expect(getNextIndex(0, 1)).toBe(0);
    expect(getPrevIndex(0, 1)).toBe(0);
  });

  it('scans dropped items with standard fallback', async () => {
    const file1 = new File(['a'], '1.png');
    const mockDataTransfer = {
      items: [],
      files: [file1],
    } as unknown as DataTransfer;

    const scanned = await scanDroppedItems(mockDataTransfer);
    expect(scanned).toEqual([file1]);
  });

  it('scans directory entries recursively', async () => {
    const fileA = new File(['a'], 'a.png');
    const fileB = new File(['b'], 'b.png');

    const mockFileEntry = {
      isFile: true,
      isDirectory: false,
      file: (cb: any) => cb(fileA),
    };

    let readCallCount = 0;
    const mockDirEntry = {
      isFile: false,
      isDirectory: true,
      createReader: () => ({
        readEntries: (cb: any) => {
          if (readCallCount === 0) {
            readCallCount++;
            cb([{ isFile: true, isDirectory: false, file: (f: any) => f(fileB) }]);
          } else {
            cb([]); // empty ends reading
          }
        },
      }),
    };

    const mockDataTransfer = {
      items: [
        {
          kind: 'file',
          webkitGetAsEntry: () => mockFileEntry,
        },
        {
          kind: 'file',
          webkitGetAsEntry: () => mockDirEntry,
        },
      ],
      files: [],
    } as unknown as DataTransfer;

    const scanned = await scanDroppedItems(mockDataTransfer);
    expect(scanned).toHaveLength(2);
    expect(scanned).toEqual([fileA, fileB]);
  });

  it('resolves correct absolute paths for dropped folder and child files', () => {
    // Dropped folder with child file containing root folder name
    expect(
      resolveEntryPath('/Users/demo/Desktop/MyPDFs', 'MyPDFs', '/MyPDFs/01.pdf')
    ).toBe('/Users/demo/Desktop/MyPDFs/01.pdf');

    // Dropped folder with nested child file
    expect(
      resolveEntryPath('/Users/demo/Desktop/MyPDFs', 'MyPDFs', '/MyPDFs/sub/02.pdf')
    ).toBe('/Users/demo/Desktop/MyPDFs/sub/02.pdf');

    // Dropped file directly
    expect(
      resolveEntryPath('/Users/demo/Desktop/photo.png', 'photo.png', '/photo.png')
    ).toBe('/Users/demo/Desktop/photo.png');

    // Relative path without leading root name
    expect(
      resolveEntryPath('/Users/demo/Desktop/MyPDFs', 'MyPDFs', '/03.pdf')
    ).toBe('/Users/demo/Desktop/MyPDFs/03.pdf');

    // Empty root path returns empty
    expect(resolveEntryPath('', 'MyPDFs', '/MyPDFs/01.pdf')).toBe('');
  });
});

