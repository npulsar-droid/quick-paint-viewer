import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Toolbar } from './components/Toolbar';
import { ImageViewer } from './components/ImageViewer';
import { FileNavigation } from './components/FileNavigation';
import { DropZone } from './components/DropZone';
import { FileItem, ToolType, DrawShape } from './types';
import {
  filterSupportedFiles,
  sortFileItems,
  getNextIndex,
  getPrevIndex,
  getFileExtension,
  scanDroppedItems,
} from './utils/fileList';

import {
  initHistory,
  pushHistory,
  undoHistory,
  redoHistory,
  canUndo,
  canRedo,
} from './utils/history';
import { loadPdfDocument, renderPdfPageToCanvas } from './utils/pdfHelper';
import { exportCombinedCanvas, downloadBlob, blobToArrayBuffer } from './utils/exportImage';
import {
  extractImageFileFromClipboardData,
  readClipboardImageFromSystem,
  buildDefaultSaveFilename,
} from './utils/clipboard';

export const App: React.FC = () => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Tools & Drawing state
  const [currentTool, setCurrentTool] = useState<ToolType>('rectangle');
  const [currentColor, setCurrentColor] = useState<string>('#000000');
  const [strokeWidth, setStrokeWidth] = useState<number>(6);
  const [history, setHistory] = useState(initHistory());

  // View state
  const [scale, setScale] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);

  // PDF specific state
  const [isPdf, setIsPdf] = useState<boolean>(false);
  const [isPdfLoading, setIsPdfLoading] = useState<boolean>(false);
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [pdfTotalPages, setPdfTotalPages] = useState<number>(1);
  const [pdfCanvas, setPdfCanvas] = useState<HTMLCanvasElement | null>(null);

  // Toast / notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  // Canvas and Image refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const lastKeydownPasteRef = useRef<number>(0);

  const currentFile = files[currentIndex] || null;

  // Append a pasted screenshot File immutably and focus it immediately
  const loadPastedImageFile = useCallback(
    (pastedFile: File) => {
      const nowMs = Date.now();
      const newItem: FileItem = {
        id: `clipboard-${nowMs}-${Math.random()}`,
        name: pastedFile.name,
        path: pastedFile.name,
        type: 'image',
        url: URL.createObjectURL(pastedFile),
        size: pastedFile.size,
        lastModified: pastedFile.lastModified,
        file: pastedFile,
        isClipboard: true,
      };

      setFiles(prev => [...prev, newItem]);
      setCurrentIndex(files.length);
      setHistory(initHistory());
      setScale(1);
      setRotation(0);
      showToast('📋 クリップボードから画像を貼り付けました！⌘S で保存できます');
    },
    [files.length, showToast]
  );

  const handlePasteFromClipboard = useCallback(async () => {
    const file = await readClipboardImageFromSystem();
    if (file) {
      loadPastedImageFile(file);
    } else {
      showToast('⚠️ クリップボードに画像がありません（⌘+Shift+Ctrl+4 等でスクショを撮ってから ⌘V）');
    }
  }, [loadPastedImageFile, showToast]);

  // Handle Files Selection (from DropZone or file open dialog)
  const handleFilesSelected = (selectedFiles: FileList | File[]) => {
    const fileArray = Array.from(selectedFiles);
    const supported = filterSupportedFiles(fileArray);

    if (supported.length === 0) {
      alert('対応している画像（PNG, JPG, WebP, GIF等）またはPDFファイルが見つかりませんでした。');
      return;
    }

    const items: FileItem[] = supported.map(file => {
      const ext = getFileExtension(file.name);
      let filePath = (file as any).path;
      if ((!filePath || !filePath.startsWith('/')) && typeof window !== 'undefined' && (window as any).electronAPI?.getPathForFile) {
        try {
          const ep = (window as any).electronAPI.getPathForFile(file);
          if (ep) filePath = ep;
        } catch (_) {}
      }

      return {
        id: `${file.name}-${file.lastModified}-${Math.random()}`,
        name: file.name,
        path: filePath || file.name,
        type: ext === 'pdf' ? 'pdf' : 'image',
        url: URL.createObjectURL(file),
        size: file.size,
        lastModified: file.lastModified,
        file,
      };
    });

    const sorted = sortFileItems(items);
    setFiles(sorted);
    setCurrentIndex(0);
    setHistory(initHistory());
    setScale(1);
    setRotation(0);

    if (sorted.length === 1) {
      showToast('ℹ️ 1枚のみ読み込まれました。フォルダごとドロップすると前後にめくれます！');
    } else {
      showToast(`🎉 ${sorted.length} 枚のファイルを読み込みました！← / → キーでめくれます`);
    }
  };

  // Switch between files
  const goToNext = useCallback(() => {
    if (files.length <= 1) {
      showToast('⚠️ 前後にめくるには、Finderからフォルダごとドロップしてください');
      return;
    }
    setCurrentIndex(prev => getNextIndex(prev, files.length));
    setHistory(initHistory());
    setScale(1);
    setRotation(0);
  }, [files.length, showToast]);

  const goToPrev = useCallback(() => {
    if (files.length <= 1) {
      showToast('⚠️ 前後にめくるには、Finderからフォルダごとドロップしてください');
      return;
    }
    setCurrentIndex(prev => getPrevIndex(prev, files.length));
    setHistory(initHistory());
    setScale(1);
    setRotation(0);
  }, [files.length, showToast]);

  // Load PDF when file changes or is a PDF (with cancellation)
  useEffect(() => {
    let isCancelled = false;

    if (!currentFile) {
      setIsPdf(false);
      setIsPdfLoading(false);
      setPdfCanvas(null);
      return;
    }

    if (currentFile.type === 'pdf') {
      setIsPdf(true);
      setIsPdfLoading(true);
      setPdfCanvas(null); // Clear previous immediately
      setPdfPage(1);

      loadPdfDocument(currentFile.file || currentFile.url)
        .then(async info => {
          if (isCancelled) return;
          setPdfTotalPages(info.numPages);
          const offscreenCanvas = document.createElement('canvas');
          await renderPdfPageToCanvas(info.pdfDoc, 1, offscreenCanvas);
          if (isCancelled) return;
          setPdfCanvas(offscreenCanvas);
          setIsPdfLoading(false);
        })
        .catch(err => {
          if (isCancelled) return;
          console.error('Failed to load PDF:', err);
          setIsPdfLoading(false);
        });
    } else {
      setIsPdf(false);
      setIsPdfLoading(false);
      setPdfCanvas(null);
    }

    return () => {
      isCancelled = true;
    };
  }, [currentFile]);


  // Handle PDF Page change
  const handlePdfNextPage = async () => {
    if (!currentFile || !isPdf || pdfPage >= pdfTotalPages) return;
    const nextPage = pdfPage + 1;
    setPdfPage(nextPage);
    const info = await loadPdfDocument(currentFile.file || currentFile.url);
    const offscreenCanvas = document.createElement('canvas');
    await renderPdfPageToCanvas(info.pdfDoc, nextPage, offscreenCanvas);
    setPdfCanvas(offscreenCanvas);
  };

  const handlePdfPrevPage = async () => {
    if (!currentFile || !isPdf || pdfPage <= 1) return;
    const prevPage = pdfPage - 1;
    setPdfPage(prevPage);
    const info = await loadPdfDocument(currentFile.file || currentFile.url);
    const offscreenCanvas = document.createElement('canvas');
    await renderPdfPageToCanvas(info.pdfDoc, prevPage, offscreenCanvas);
    setPdfCanvas(offscreenCanvas);
  };

  // Drawing Shape Add
  const handleAddShape = (shape: DrawShape) => {
    setHistory(prev => pushHistory(prev, [...prev.present, shape]));
  };

  // Undo / Redo
  const handleUndo = useCallback(() => {
    setHistory(prev => undoHistory(prev));
  }, []);

  const handleRedo = useCallback(() => {
    setHistory(prev => redoHistory(prev));
  }, []);

  // Save current image + shapes
  const handleSave = useCallback(async () => {
    if (!currentFile) return;

    try {
      const hasEdits = history.present.length > 0;
      const saveFilename = buildDefaultSaveFilename(
        currentFile.name,
        hasEdits,
        Boolean(currentFile.isClipboard)
      );

      let blob: Blob;
      if (!isPdf && !hasEdits && currentFile.file) {
        blob = currentFile.file;
      } else {
        const base = isPdf ? pdfCanvas : baseImageRef.current;
        if (!base) return;
        blob = await exportCombinedCanvas(base, history.present);
      }

      if (typeof window !== 'undefined' && (window as any).electronAPI?.saveImageDialog) {
        const buffer = await blobToArrayBuffer(blob);
        const result = await (window as any).electronAPI.saveImageDialog(saveFilename, buffer);
        if (result && !result.canceled && result.filePath) {
          setFiles(prev =>
            prev.map((item, idx) =>
              idx === currentIndex
                ? {
                    ...item,
                    name: result.fileName || saveFilename,
                    path: result.filePath,
                    isClipboard: false,
                  }
                : item
            )
          );
          showToast(`💾 保存しました: ${result.fileName || saveFilename}`);
        }
        return;
      }

      downloadBlob(blob, saveFilename);
      showToast(`💾 画像を保存しました: ${saveFilename}`);
    } catch (err) {
      console.error('Error saving image:', err);
      alert('保存中にエラーが発生しました');
    }
  }, [currentFile, currentIndex, isPdf, pdfCanvas, history.present, showToast]);

  // Show in Finder (open -R)
  const handleShowInFolder = useCallback(async () => {
    if (!currentFile) return;

    let path = currentFile.path;
    const name = currentFile.name;

    // Electron IPC with webUtils fallback if path wasn't set
    if ((!path || !path.startsWith('/')) && typeof window !== 'undefined' && (window as any).electronAPI?.getPathForFile && currentFile.file) {
      try {
        const ep = (window as any).electronAPI.getPathForFile(currentFile.file);
        if (ep && ep.startsWith('/')) {
          path = ep;
        }
      } catch (_) {}
    }

    showToast(`🔍 Finderで検索中: ${name}...`);

    // Electron IPC
    if ((window as any).electronAPI?.showItemInFolder && path && path.startsWith('/')) {
      const success = await (window as any).electronAPI.showItemInFolder(path);
      if (success) {
        showToast(`📂 Finderで表示しました: ${name}`);
        return;
      }
    }

    // Local dev server API with Spotlight fallback
    try {
      const query = new URLSearchParams();
      if (path && path.startsWith('/')) {
        query.set('path', path);
      }
      query.set('name', name);

      const res = await fetch(`/api/show-in-folder?${query.toString()}`);
      if (res.ok) {
        showToast(`📂 Finderで表示しました: ${name}`);
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(`⚠️ ${data.error || 'ファイルが見つかりませんでした'}`);
      }
    } catch (err) {
      console.error('Failed to show in folder:', err);
      showToast('⚠️ Finder連携エラー');
    }
  }, [currentFile, showToast]);



  // Global Clipboard Paste event (Cmd+V / menu paste)
  useEffect(() => {
    const handleWindowPaste = async (e: ClipboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (Date.now() - lastKeydownPasteRef.current < 80) {
        return;
      }

      const directFile = extractImageFileFromClipboardData(e.clipboardData);
      if (directFile) {
        e.preventDefault();
        loadPastedImageFile(directFile);
        return;
      }

      const sysFile = await readClipboardImageFromSystem();
      if (sysFile) {
        e.preventDefault();
        loadPastedImageFile(sysFile);
      } else {
        showToast('⚠️ クリップボードに画像がありません（⌘+Shift+Ctrl+4 等でスクショを撮ってから ⌘V）');
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [loadPastedImageFile, showToast]);

  // Global Keyboard Shortcuts (Arrow keys for fast browsing, Cmd+Z, Cmd+S, Cmd+V)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Fast next / previous file with Arrow keys
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToPrev();
      }

      // Undo: Cmd+Z (Mac) or Ctrl+Z
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }

      // Redo: Cmd+Shift+Z or Ctrl+Y
      if (
        ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault();
        handleRedo();
      }

      // Save: Cmd+S
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }

      // Paste fallback: Cmd+V (deduped with paste event via lastKeydownPasteRef)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v' && !e.shiftKey) {
        if (typeof window !== 'undefined' && (window as any).electronAPI?.readClipboardImage) {
          e.preventDefault();
          lastKeydownPasteRef.current = Date.now();
          handlePasteFromClipboard();
        }
      }

      // Zoom keys: + / -
      if (e.key === '=' || e.key === '+') {
        setScale(s => Math.min(s + 0.25, 4));
      } else if (e.key === '-') {
        setScale(s => Math.max(s - 0.25, 0.25));
      } else if (e.key === '0') {
        setScale(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev, handleUndo, handleRedo, handleSave, handlePasteFromClipboard]);

  return (
    <div
      onDragOver={e => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={async e => {
        e.preventDefault();
        e.stopPropagation();
        const scanned = await scanDroppedItems(e.dataTransfer);
        if (scanned.length > 0) {
          handleFilesSelected(scanned);
        }
      }}
      className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans relative"
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-slate-800/95 text-slate-100 px-4 py-2 rounded-xl shadow-2xl border border-sky-500/50 backdrop-blur text-xs flex items-center gap-2 animate-bounce">
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Toolbar */}

      {files.length > 0 && (
        <Toolbar
          currentTool={currentTool}
          onSelectTool={setCurrentTool}
          currentColor={currentColor}
          onSelectColor={setCurrentColor}
          strokeWidth={strokeWidth}
          onChangeStrokeWidth={setStrokeWidth}
          canUndo={canUndo(history)}
          canRedo={canRedo(history)}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSave={handleSave}
          onZoomIn={() => setScale(s => Math.min(s + 0.25, 4))}
          onZoomOut={() => setScale(s => Math.max(s - 0.25, 0.25))}
          onResetZoom={() => setScale(1)}
          onRotate={() => setRotation(r => (r + 90) % 360)}
          onOpenNew={() => setFiles([])}
          onPasteFromClipboard={handlePasteFromClipboard}
          hasEdits={history.present.length > 0 || Boolean(currentFile?.isClipboard)}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 relative flex items-center justify-center overflow-hidden">
        {files.length === 0 ? (
          <div className="w-full h-full p-8 max-w-4xl mx-auto flex items-center justify-center">
            <DropZone
              onFilesSelected={handleFilesSelected}
              onPasteFromClipboard={handlePasteFromClipboard}
            />
          </div>
        ) : (
          <ImageViewer
            imageUrl={currentFile?.url || ''}
            isPdf={isPdf}
            isPdfLoading={isPdfLoading}
            pdfCanvas={pdfCanvas}
            currentTool={currentTool}

            currentColor={currentColor}
            strokeWidth={strokeWidth}
            shapes={history.present}
            onAddShape={handleAddShape}
            onNext={goToNext}
            onPrev={goToPrev}
            hasNext={files.length > 1}
            hasPrev={files.length > 1}
            scale={scale}
            rotation={rotation}
            canvasRef={canvasRef}
            baseImageRef={baseImageRef}
          />
        )}
      </main>

      {/* Bottom Footer Navigation */}
      {files.length > 0 && (
        <FileNavigation
          currentFile={currentFile}
          currentIndex={currentIndex}
          totalFiles={files.length}
          onNext={goToNext}
          onPrev={goToPrev}
          isPdf={isPdf}
          pdfPage={pdfPage}
          pdfTotalPages={pdfTotalPages}
          onPdfNextPage={handlePdfNextPage}
          onPdfPrevPage={handlePdfPrevPage}
          onShowInFolder={handleShowInFolder}
        />
      )}

    </div>
  );
};

export default App;
