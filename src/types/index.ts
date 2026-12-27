export type ToolType =
  | 'select'     // 移動・選択
  | 'rectangle'  // 矩形塗りつぶし（黒・白・カラー）
  | 'mosaic'     // モザイク/ぼかし
  | 'pen'        // フリーハンドペン
  | 'highlighter'// 蛍光ペン
  | 'text'       // テキスト注釈
  | 'eraser';    // 消しゴム

export interface FileItem {
  id: string;
  name: string;
  path: string;
  type: 'image' | 'pdf';
  url: string;
  size?: number;
  lastModified?: number;
  file?: File;
  isClipboard?: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface DrawShape {
  id: string;
  type: ToolType;
  color: string;
  strokeWidth: number;
  points?: Point[];
  rect?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  text?: string;
  fontSize?: number;
  mosaicBlockSize?: number;
}

export interface ViewerState {
  scale: number;
  rotation: number; // 0, 90, 180, 270
  offset: Point;
  fitMode: 'fit' | 'original' | 'width';
}

export interface EditorHistoryState {
  past: DrawShape[][];
  present: DrawShape[];
  future: DrawShape[][];
}
