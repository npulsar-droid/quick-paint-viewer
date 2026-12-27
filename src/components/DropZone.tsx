import React, { useRef, useState } from 'react';
import { FolderOpen, Image as ImageIcon, FileText, Upload, Loader2, ClipboardPaste } from 'lucide-react';
import { scanDroppedItems } from '../utils/fileList';

interface DropZoneProps {
  onFilesSelected: (files: FileList | File[]) => void;
  onPasteFromClipboard?: () => void;
}

export const DropZone: React.FC<DropZoneProps> = ({
  onFilesSelected,
  onPasteFromClipboard,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setIsScanning(true);
    try {
      const scanned = await scanDroppedItems(e.dataTransfer);
      if (scanned.length > 0) {
        onFilesSelected(scanned);
      }
    } finally {
      setIsScanning(false);
    }
  };


  return (
    <div
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className="flex flex-col items-center justify-center h-full w-full border-2 border-dashed border-slate-700 hover:border-sky-500 rounded-2xl bg-slate-900/80 p-8 transition-colors"
    >
      <div className="w-20 h-20 rounded-full bg-slate-800/80 flex items-center justify-center mb-6 shadow-inner text-sky-400">
        {isScanning ? (
          <Loader2 className="w-10 h-10 animate-spin text-sky-400" />
        ) : (
          <Upload className="w-10 h-10 animate-pulse" />
        )}
      </div>

      <h2 className="text-2xl font-bold mb-2 text-slate-100">
        {isScanning ? 'フォルダ内の画像をスキャン中...' : '画像・PDF・フォルダをここにドロップ'}
      </h2>

      <p className="text-sm text-slate-400 mb-8 text-center max-w-md">
        ファイルを1枚ドロップするか、フォルダ全体をドロップすると、
        <br />
        <span className="text-sky-300 font-semibold">← / → キー連打</span> でフォルダ内をサクサク連続閲覧できます。
        <br />
        <span className="text-emerald-300 font-semibold">⌘+Shift+Ctrl+4</span> 等のスクショも <span className="text-emerald-300 font-semibold">⌘V</span> で直接貼り付け＆保存できます！
      </p>

      <div className="flex flex-wrap justify-center gap-4">
        {/* Hidden inputs */}
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          multiple
          accept="image/*,.pdf"
          onChange={e => e.target.files && onFilesSelected(e.target.files)}
        />
        <input
          type="file"
          ref={folderInputRef}
          className="hidden"
          // @ts-ignore
          webkitdirectory=""
          directory=""
          multiple
          onChange={e => e.target.files && onFilesSelected(e.target.files)}
        />

        <button
          onClick={() => folderInputRef.current?.click()}
          className="flex items-center gap-2 px-5 py-3 bg-sky-600 hover:bg-sky-500 active:bg-sky-700 text-white rounded-xl font-medium shadow-lg hover:shadow-sky-500/20 transition-all cursor-pointer"
        >
          <FolderOpen className="w-5 h-5" />
          フォルダを選択
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 px-5 py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 border border-slate-700 rounded-xl font-medium shadow transition-all cursor-pointer"
        >
          <ImageIcon className="w-5 h-5" />
          ファイルを選択
        </button>

        <button
          onClick={() => onPasteFromClipboard?.()}
          title="クリップボードのスクショを貼り付け (Cmd + V)"
          className="flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white rounded-xl font-medium shadow-lg hover:shadow-emerald-500/20 transition-all cursor-pointer"
        >
          <ClipboardPaste className="w-5 h-5" />
          スクショを貼り付け (⌘V)
        </button>
      </div>

      <div className="mt-8 flex items-center gap-6 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-emerald-400" />
          PNG / JPG / WebP / GIF
        </span>
        <span className="flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-rose-400" />
          PDF対応
        </span>
      </div>
    </div>
  );
};
