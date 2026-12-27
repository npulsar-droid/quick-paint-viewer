import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

import { describe, it, expect, vi } from 'vitest';
import { DropZone } from '../components/DropZone';
import { Toolbar } from '../components/Toolbar';
import { FileNavigation } from '../components/FileNavigation';
import { FileItem } from '../types';

describe('UI Components', () => {
  it('renders DropZone with folder, file, and paste buttons', async () => {
    const onFilesSelected = vi.fn();
    const onPasteFromClipboard = vi.fn();
    const { container } = render(
      <DropZone onFilesSelected={onFilesSelected} onPasteFromClipboard={onPasteFromClipboard} />
    );

    expect(screen.getByText(/画像・PDF・フォルダをここにドロップ/i)).toBeInTheDocument();
    expect(screen.getByText(/フォルダを選択/i)).toBeInTheDocument();
    expect(screen.getByText(/ファイルを選択/i)).toBeInTheDocument();

    const pasteBtn = screen.getByText(/スクショを貼り付け/i);
    expect(pasteBtn).toBeInTheDocument();
    fireEvent.click(pasteBtn);
    expect(onPasteFromClipboard).toHaveBeenCalledTimes(1);

    const dropDiv = container.firstChild as HTMLElement;
    fireEvent.dragOver(dropDiv);

    const testFile = new File(['123'], 'test.png', { type: 'image/png' });
    fireEvent.drop(dropDiv, {
      dataTransfer: {
        items: [],
        files: [testFile],
      },
    });

    await waitFor(() => {
      expect(onFilesSelected).toHaveBeenCalled();
    });
  });



  it('renders Toolbar and switches tools', () => {
    const onSelectTool = vi.fn();
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const onSave = vi.fn();

    const onOpenNew = vi.fn();
    const onPasteFromClipboard = vi.fn();

    render(
      <Toolbar
        currentTool="rectangle"
        onSelectTool={onSelectTool}
        currentColor="#000000"
        onSelectColor={vi.fn()}
        strokeWidth={4}
        onChangeStrokeWidth={vi.fn()}
        canUndo={true}
        canRedo={false}
        onUndo={onUndo}
        onRedo={onRedo}
        onSave={onSave}
        onZoomIn={vi.fn()}
        onZoomOut={vi.fn()}
        onResetZoom={vi.fn()}
        onRotate={vi.fn()}
        onOpenNew={onOpenNew}
        onPasteFromClipboard={onPasteFromClipboard}
        hasEdits={true}
      />
    );

    const pasteToolbarBtn = screen.getByTitle(/クリップボードから画像を貼り付け/i);
    fireEvent.click(pasteToolbarBtn);
    expect(onPasteFromClipboard).toHaveBeenCalledTimes(1);

    // Save button exists
    const saveBtn = screen.getByTitle(/画像を保存/i);
    expect(saveBtn).toBeInTheDocument();
    fireEvent.click(saveBtn);
    expect(onSave).toHaveBeenCalled();

    // Mosaic tool click
    const mosaicBtn = screen.getByTitle(/モザイク/i);
    fireEvent.click(mosaicBtn);
    expect(onSelectTool).toHaveBeenCalledWith('mosaic');

    // Pen tool click
    const penBtn = screen.getByTitle(/ペン/i);
    fireEvent.click(penBtn);
    expect(onSelectTool).toHaveBeenCalledWith('pen');

    // Highlighter tool click
    const highBtn = screen.getByTitle(/蛍光マーカー/i);
    fireEvent.click(highBtn);
    expect(onSelectTool).toHaveBeenCalledWith('highlighter');

    // Text tool click
    const textBtn = screen.getByTitle(/テキスト注釈/i);
    fireEvent.click(textBtn);
    expect(onSelectTool).toHaveBeenCalledWith('text');

    // Eraser tool click
    const eraserBtn = screen.getByTitle(/消しゴム/i);
    fireEvent.click(eraserBtn);
    expect(onSelectTool).toHaveBeenCalledWith('eraser');

    // Select mode
    const selectBtn = screen.getByTitle(/選択・閲覧モード/i);
    fireEvent.click(selectBtn);
    expect(onSelectTool).toHaveBeenCalledWith('select');

    // Undo button click
    const undoBtn = screen.getByTitle(/元に戻す/i);
    fireEvent.click(undoBtn);
    expect(onUndo).toHaveBeenCalled();

    // Zoom in, Zoom out, Reset zoom, Rotate, Open new
    const zoomInBtn = screen.getByTitle(/拡大/i);
    const zoomOutBtn = screen.getByTitle(/縮小/i);
    const resetZoomBtn = screen.getByTitle(/フィット表示/i);
    const rotateBtn = screen.getByTitle(/右に90度回転/i);
    const openNewBtn = screen.getByTitle(/別の画像やフォルダを開く/i);

    fireEvent.click(zoomInBtn);
    fireEvent.click(zoomOutBtn);
    fireEvent.click(resetZoomBtn);
    fireEvent.click(rotateBtn);
    fireEvent.click(openNewBtn);
  });

  it('renders FileNavigation correctly', () => {
    const file: FileItem = {
      id: '1',
      name: 'sample_photo.png',
      path: '/path/sample_photo.png',
      type: 'image',
      url: 'blob://test',
    };

    const onNext = vi.fn();
    const onPrev = vi.fn();
    const onShowInFolder = vi.fn();

    render(
      <FileNavigation
        currentFile={file}
        currentIndex={2}
        totalFiles={10}
        onNext={onNext}
        onPrev={onPrev}
        onShowInFolder={onShowInFolder}
      />
    );

    expect(screen.getByText('sample_photo.png')).toBeInTheDocument();
    expect(screen.getByText(/3/)).toBeInTheDocument();
    expect(screen.getByText(/\/ 10/)).toBeInTheDocument();

    const showFolderBtn = screen.getByTitle(/Finderでこのファイルを表示/i);
    fireEvent.click(showFolderBtn);
    expect(onShowInFolder).toHaveBeenCalled();

    const nextBtn = screen.getByTitle(/次の画像/i);
    fireEvent.click(nextBtn);
    expect(onNext).toHaveBeenCalled();

    const prevBtn = screen.getByTitle(/前の画像/i);
    fireEvent.click(prevBtn);
    expect(onPrev).toHaveBeenCalled();
  });


  it('renders FileNavigation with PDF controls correctly', () => {
    const file: FileItem = {
      id: 'pdf-1',
      name: 'document.pdf',
      path: '/path/document.pdf',
      type: 'pdf',
      url: 'blob://pdf',
    };

    const onNext = vi.fn();
    const onPrev = vi.fn();
    const onPdfNext = vi.fn();
    const onPdfPrev = vi.fn();

    render(
      <FileNavigation
        currentFile={file}
        currentIndex={0}
        totalFiles={5}
        onNext={onNext}
        onPrev={onPrev}
        isPdf={true}
        pdfPage={2}
        pdfTotalPages={5}
        onPdfNextPage={onPdfNext}
        onPdfPrevPage={onPdfPrev}
      />
    );

    expect(screen.getByText('document.pdf')).toBeInTheDocument();
    expect(screen.getByText(/ページ 2 \/ 5/i)).toBeInTheDocument();
  });
});

