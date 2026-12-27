import React from 'react';
import { ChevronLeft, ChevronRight, FileText, Image as ImageIcon, FolderSearch } from 'lucide-react';
import { FileItem } from '../types';

interface FileNavigationProps {
  currentFile: FileItem | null;
  currentIndex: number;
  totalFiles: number;
  onNext: () => void;
  onPrev: () => void;
  isPdf?: boolean;
  pdfPage?: number;
  pdfTotalPages?: number;
  onPdfNextPage?: () => void;
  onPdfPrevPage?: () => void;
  onShowInFolder?: () => void;
}

export const FileNavigation: React.FC<FileNavigationProps> = ({
  currentFile,
  currentIndex,
  totalFiles,
  onNext,
  onPrev,
  isPdf,
  pdfPage = 1,
  pdfTotalPages = 1,
  onPdfNextPage,
  onPdfPrevPage,
  onShowInFolder,
}) => {
  if (!currentFile) return null;

  return (
    <footer className="h-10 bg-slate-900 border-t border-slate-800 px-4 flex items-center justify-between text-xs text-slate-400 select-none shrink-0 z-20">
      {/* File Info & Show in Folder button */}
      <div className="flex items-center gap-2 max-w-[45%] truncate">
        {isPdf ? (
          <FileText className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
        <span className="text-slate-200 font-medium truncate" title={currentFile.name}>
          {currentFile.name}
        </span>

        {onShowInFolder && (
          <button
            onClick={onShowInFolder}
            title="Finderでこのファイルを表示 (Show in Folder)"
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 transition text-[11px] shrink-0 cursor-pointer ml-1"
          >
            <FolderSearch className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Finderで表示</span>
          </button>
        )}
      </div>


      {/* Center: File Index and Fast Navigation */}
      <div className="flex items-center gap-4">
        {/* PDF Page Navigator (if applicable) */}
        {isPdf && pdfTotalPages > 1 && (
          <div className="flex items-center gap-1.5 bg-slate-800 px-2 py-0.5 rounded text-slate-300">
            <button
              onClick={onPdfPrevPage}
              disabled={pdfPage <= 1}
              className="hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span>
              ページ {pdfPage} / {pdfTotalPages}
            </span>
            <button
              onClick={onPdfNextPage}
              disabled={pdfPage >= pdfTotalPages}
              className="hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Global File Counter and Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onPrev}
            title={totalFiles > 1 ? "前の画像 (← キー)" : "フォルダをドロップすると前後にめくれます"}
            disabled={totalFiles <= 1}
            className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="font-semibold text-slate-200">
            {currentIndex + 1} <span className="text-slate-500 font-normal">/ {totalFiles}</span>
          </span>

          <button
            onClick={onNext}
            title={totalFiles > 1 ? "次の画像 (→ キー)" : "フォルダをドロップすると前後にめくれます"}
            disabled={totalFiles <= 1}
            className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {totalFiles === 1 && (
            <span className="text-[11px] text-amber-400/90 ml-2 animate-pulse hidden md:inline">
              ⚠️ 1枚のみ読み込み中：フォルダごとドロップすると次々めくれます
            </span>
          )}
        </div>

      </div>

      {/* Shortcut hint */}
      <div className="text-[11px] text-slate-500 hidden sm:flex items-center gap-3">
        <span>
          <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-400">←</kbd>{' '}
          <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-400">→</kbd> 前後めくり
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-400">⌘S</kbd> 保存
        </span>
      </div>
    </footer>
  );
};
