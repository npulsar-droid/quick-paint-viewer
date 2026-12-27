import React from 'react';
import {
  MousePointer,
  Square,
  Grid,
  Pencil,
  Highlighter,
  Type,
  Eraser,
  Undo2,
  Redo2,
  Save,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCw,
  FolderOpen,
  ClipboardPaste,
} from 'lucide-react';
import { ToolType } from '../types';

interface ToolbarProps {
  currentTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  currentColor: string;
  onSelectColor: (color: string) => void;
  strokeWidth: number;
  onChangeStrokeWidth: (width: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onRotate: () => void;
  onOpenNew: () => void;
  onPasteFromClipboard?: () => void;
  hasEdits: boolean;
}

const PRESET_COLORS = [
  '#000000', // 黒（隠し用定番）
  '#ffffff', // 白（隠し用定番）
  '#ef4444', // 赤
  '#3b82f6', // 青
  '#eab308', // 黄色
  '#22c55e', // 緑
  '#64748b', // グレー
];

export const Toolbar: React.FC<ToolbarProps> = ({
  currentTool,
  onSelectTool,
  currentColor,
  onSelectColor,
  strokeWidth,
  onChangeStrokeWidth,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onRotate,
  onOpenNew,
  onPasteFromClipboard,
  hasEdits,
}) => {
  return (
    <header className="h-14 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between gap-4 select-none shrink-0 z-20">
      {/* Left: File actions & Navigation info */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenNew}
          title="別の画像やフォルダを開く"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition cursor-pointer"
        >
          <FolderOpen className="w-4 h-4 text-sky-400" />
          開く
        </button>

        <button
          onClick={() => onPasteFromClipboard?.()}
          title="クリップボードから画像を貼り付け (Cmd + V)"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition cursor-pointer"
        >
          <ClipboardPaste className="w-4 h-4 text-emerald-400" />
          貼り付け
        </button>

        <div className="h-5 w-[1px] bg-slate-800 mx-1" />

        {/* View vs Paint Tools */}
        <button
          onClick={() => onSelectTool('select')}
          title="選択・閲覧モード (スペースキー+ドラッグで移動)"
          className={`p-2 rounded-lg transition cursor-pointer ${
            currentTool === 'select'
              ? 'bg-sky-600 text-white shadow-md'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <MousePointer className="w-4 h-4" />
        </button>
      </div>

      {/* Center: Paint Tools */}
      <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
        <button
          onClick={() => onSelectTool('rectangle')}
          title="矩形塗りつぶし (ドラッグして一瞬で隠す)"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
            currentTool === 'rectangle'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Square className="w-4 h-4 fill-current" />
          <span>四角隠し</span>
        </button>

        <button
          onClick={() => onSelectTool('mosaic')}
          title="モザイク (ドラッグ範囲をピクセル化して隠す)"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
            currentTool === 'mosaic'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>モザイク</span>
        </button>

        <button
          onClick={() => onSelectTool('pen')}
          title="ペン (自由描画)"
          className={`p-2 rounded-lg transition cursor-pointer ${
            currentTool === 'pen'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <Pencil className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('highlighter')}
          title="蛍光マーカー (半透明ライン)"
          className={`p-2 rounded-lg transition cursor-pointer ${
            currentTool === 'highlighter'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <Highlighter className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('text')}
          title="テキスト注釈"
          className={`p-2 rounded-lg transition cursor-pointer ${
            currentTool === 'text'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <Type className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('eraser')}
          title="消しゴム"
          className={`p-2 rounded-lg transition cursor-pointer ${
            currentTool === 'eraser'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <Eraser className="w-4 h-4" />
        </button>

        {/* Color Palette (Active for rect/pen/highlighter/text) */}
        {currentTool !== 'mosaic' && currentTool !== 'eraser' && (
          <>
            <div className="h-5 w-[1px] bg-slate-800 mx-1" />
            <div className="flex items-center gap-1 px-1">
              {PRESET_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => onSelectColor(color)}
                  style={{ backgroundColor: color }}
                  className={`w-5 h-5 rounded-full border border-slate-600 transition-transform cursor-pointer ${
                    currentColor === color ? 'scale-125 ring-2 ring-sky-400' : 'hover:scale-110'
                  }`}
                />
              ))}
            </div>

            {/* Stroke Width Slider */}
            <div className="flex items-center gap-1.5 px-2">
              <span className="text-[10px] text-slate-400">太さ</span>
              <input
                type="range"
                min="1"
                max="40"
                value={strokeWidth}
                onChange={e => onChangeStrokeWidth(Number(e.target.value))}
                className="w-16 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-500"
              />
            </div>
          </>
        )}
      </div>

      {/* Right: Undo/Redo, Zoom, Save */}
      <div className="flex items-center gap-2">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="元に戻す (Cmd + Z)"
          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="やり直し (Cmd + Shift + Z)"
          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="h-5 w-[1px] bg-slate-800 mx-1" />

        {/* Zoom Controls */}
        <button
          onClick={onZoomOut}
          title="縮小 (-)"
          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <button
          onClick={onResetZoom}
          title="フィット表示"
          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        <button
          onClick={onZoomIn}
          title="拡大 (+)"
          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <button
          onClick={onRotate}
          title="右に90度回転"
          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <div className="h-5 w-[1px] bg-slate-800 mx-1" />

        {/* Save button */}
        <button
          onClick={onSave}
          title="画像を保存 (Cmd + S)"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition cursor-pointer ${
            hasEdits
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white animate-pulse'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
          }`}
        >
          <Save className="w-4 h-4" />
          <span>保存</span>
        </button>
      </div>
    </header>
  );
};
