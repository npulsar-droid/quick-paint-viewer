import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';

describe('App Integration Flow', () => {
  beforeEach(() => {
    global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
    delete (window as any).electronAPI;
  });

  it('renders initial dropzone when no files are loaded', () => {
    render(<App />);
    expect(screen.getByText(/画像・PDF・フォルダをここにドロップ/i)).toBeInTheDocument();
  });

  it('loads files via input and shows toolbar and viewer', async () => {
    const { container } = render(<App />);

    const file1 = new File(['dummy1'], 'image1.png', { type: 'image/png' });
    const file2 = new File(['dummy2'], 'image2.jpg', { type: 'image/jpeg' });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).not.toBeNull();

    Object.defineProperty(fileInput, 'files', {
      value: [file1, file2],
    });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByTitle('image1.png')).toBeInTheDocument();
    });

    // Test Arrow Right Navigation
    fireEvent.keyDown(window, { key: 'ArrowRight' });

    await waitFor(() => {
      expect(screen.getByTitle('image2.jpg')).toBeInTheDocument();
    });

    // Test Arrow Left Navigation
    fireEvent.keyDown(window, { key: 'ArrowLeft' });

    await waitFor(() => {
      expect(screen.getByTitle('image1.png')).toBeInTheDocument();
    });

    // Test dropping single file shows hint toast
    const singleFile = new File(['1'], 'only_one.png', { type: 'image/png' });
    const appContainer = container.firstChild as HTMLElement;
    fireEvent.drop(appContainer, {
      dataTransfer: {
        items: [],
        files: [singleFile],
      },
    });

    await waitFor(() => {
      expect(screen.getByText(/1枚のみ読み込まれました/i)).toBeInTheDocument();
    });

    // Dismiss toast
    const closeToastBtn = screen.getByText('✕');
    fireEvent.click(closeToastBtn);



    // Test Keyboard Zoom (+ / -)
    fireEvent.keyDown(window, { key: '+' });
    fireEvent.keyDown(window, { key: '-' });
    fireEvent.keyDown(window, { key: '0' });
  });

  it('handles shortcuts for undo and save', async () => {
    const { container } = render(<App />);

    const file = new File(['dummy'], 'photo.png', { type: 'image/png' });
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;

    Object.defineProperty(fileInput, 'files', {
      value: [file],
    });
    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByText('photo.png')).toBeInTheDocument();
    });

    // Press Cmd+Z (undo), Cmd+Shift+Z (redo), Cmd+S (save)
    fireEvent.keyDown(window, { key: 'z', metaKey: true });
    fireEvent.keyDown(window, { key: 'z', metaKey: true, shiftKey: true });
    fireEvent.keyDown(window, { key: 's', metaKey: true });
  });

  it('pastes screenshot from clipboard event and saves via native Electron save dialog', async () => {
    const saveImageDialogMock = vi.fn().mockResolvedValue({
      canceled: false,
      filePath: '/Users/demo/Desktop/saved_shot.png',
      fileName: 'saved_shot.png',
    });
    const showItemInFolderMock = vi.fn().mockResolvedValue(true);

    (window as any).electronAPI = {
      readClipboardImage: vi.fn().mockResolvedValue(new Uint8Array([137, 80, 78, 71])),
      saveImageDialog: saveImageDialogMock,
      showItemInFolder: showItemInFolderMock,
    };

    // Mock HTMLCanvasElement.prototype.toBlob for exportCombinedCanvas in JSDOM
    const originalToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
      cb(new Blob(['merged-png'], { type: 'image/png' }));
    };

    try {
      render(<App />);

      const clipFile = new File(['clip-bytes'], 'clipboard.png', { type: 'image/png' });
      fireEvent.paste(window, {
        clipboardData: {
          items: [
            {
              kind: 'file',
              type: 'image/png',
              getAsFile: () => clipFile,
            },
          ],
          files: [clipFile],
        },
      });

      await waitFor(() => {
        expect(screen.getByText(/クリップボードから画像を貼り付けました/i)).toBeInTheDocument();
      });

      // Verify pasted screenshot filename appears in navigation
      const screenshotTitleEl = screen.getByText(/^screenshot_\d{8}_\d{6}\.png$/);
      expect(screenshotTitleEl).toBeInTheDocument();

      // Trigger save via toolbar button
      const saveBtn = screen.getByTitle(/画像を保存/i);
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(saveImageDialogMock).toHaveBeenCalledTimes(1);
      });

      // After native save, filename updates to saved_shot.png and Show in Finder uses new path
      await waitFor(() => {
        expect(screen.getByText('saved_shot.png')).toBeInTheDocument();
      });

      const showInFinderBtn = screen.getByTitle(/Finderでこのファイルを表示/i);
      fireEvent.click(showInFinderBtn);

      await waitFor(() => {
        expect(showItemInFolderMock).toHaveBeenCalledWith('/Users/demo/Desktop/saved_shot.png');
      });
    } finally {
      HTMLCanvasElement.prototype.toBlob = originalToBlob;
    }
  });

  it('pastes screenshot via DropZone button and appends when pasting on top of existing files', async () => {
    (window as any).electronAPI = {
      readClipboardImage: vi
        .fn()
        .mockResolvedValueOnce(null) // first click: empty clipboard
        .mockResolvedValueOnce(new Uint8Array([137, 80, 78, 71])) // second click: has image
        .mockResolvedValueOnce(new Uint8Array([137, 80, 78, 71])), // third paste via toolbar: appends
    };

    render(<App />);

    // 1. Empty clipboard shows warning toast
    const dropZonePasteBtn = screen.getByText(/スクショを貼り付け/i);
    fireEvent.click(dropZonePasteBtn);

    await waitFor(() => {
      expect(screen.getByText(/クリップボードに画像がありません/i)).toBeInTheDocument();
    });

    // 2. Non-empty clipboard opens viewer with 1 image
    fireEvent.click(dropZonePasteBtn);

    await waitFor(() => {
      expect(screen.getByText(/\/ 1/)).toBeInTheDocument();
    });

    // 3. Clicking toolbar paste button appends 2nd image and switches to 2 / 2
    const toolbarPasteBtn = screen.getByTitle(/クリップボードから画像を貼り付け/i);
    fireEvent.click(toolbarPasteBtn);

    await waitFor(() => {
      expect(screen.getByText(/\/ 2/)).toBeInTheDocument();
    });
  });
});
