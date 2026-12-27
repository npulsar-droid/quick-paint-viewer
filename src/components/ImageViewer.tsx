import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DrawShape, Point, ToolType } from '../types';
import { drawAllShapes, drawShapeOnCanvas } from '../utils/canvasDraw';

interface ImageViewerProps {
  imageUrl: string;
  isPdf?: boolean;
  isPdfLoading?: boolean;
  pdfCanvas?: HTMLCanvasElement | null;
  currentTool: ToolType;

  currentColor: string;
  strokeWidth: number;
  shapes: DrawShape[];
  onAddShape: (shape: DrawShape) => void;
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
  scale: number;
  rotation: number;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  baseImageRef: React.RefObject<HTMLImageElement | null>;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({
  imageUrl,
  isPdf,
  isPdfLoading,
  pdfCanvas,
  currentTool,
  currentColor,
  strokeWidth,
  shapes,
  onAddShape,
  onNext,
  onPrev,
  scale,
  rotation,
  canvasRef,
  baseImageRef,
}) => {

  const containerRef = useRef<HTMLDivElement>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });

  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [previewRect, setPreviewRect] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  // Load image dimensions
  useEffect(() => {
    if (isPdf && pdfCanvas) {
      setImageSize({ width: pdfCanvas.width, height: pdfCanvas.height });
      return;
    }

    if (!imageUrl) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;
    img.onload = () => {
      setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
    };
  }, [imageUrl, isPdf, pdfCanvas]);

  // Re-draw base and shapes on edit canvas
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // If PDF, always fill pure white background first!
    if (isPdf) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // If we have a base PDF canvas, draw it first
    if (isPdf && pdfCanvas) {
      ctx.drawImage(pdfCanvas, 0, 0);
    } else if (baseImageRef.current && baseImageRef.current.complete) {
      ctx.drawImage(baseImageRef.current, 0, 0);
    }

    // Draw committed shapes
    drawAllShapes(ctx, shapes);


    // Draw active drawing shape preview
    if (isDrawing) {
      if (currentTool === 'rectangle' && previewRect) {
        drawShapeOnCanvas(ctx, {
          id: 'preview',
          type: 'rectangle',
          color: currentColor,
          strokeWidth,
          rect: previewRect,
        });
      } else if (currentTool === 'mosaic' && previewRect) {
        drawShapeOnCanvas(ctx, {
          id: 'preview',
          type: 'mosaic',
          color: '',
          strokeWidth,
          rect: previewRect,
          mosaicBlockSize: 12,
        });
      } else if ((currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'eraser') && currentPoints.length > 1) {
        drawShapeOnCanvas(ctx, {
          id: 'preview',
          type: currentTool,
          color: currentColor,
          strokeWidth,
          points: currentPoints,
        });
      }
    }
  }, [canvasRef, baseImageRef, isPdf, pdfCanvas, shapes, isDrawing, currentTool, currentColor, strokeWidth, previewRect, currentPoints]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas, imageSize]);

  // Convert client mouse event to canvas coordinate
  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (currentTool === 'select') return;
    const pt = getCanvasCoordinates(e);

    setIsDrawing(true);
    setStartPoint(pt);

    if (currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'eraser') {
      setCurrentPoints([pt]);
    } else if (currentTool === 'text') {
      const text = window.prompt('追加するテキストを入力してください:');
      if (text) {
        onAddShape({
          id: String(Date.now()),
          type: 'text',
          color: currentColor,
          strokeWidth: 1,
          text,
          fontSize: Math.max(16, strokeWidth * 2),
          rect: { x: pt.x, y: pt.y, width: 0, height: 0 },
        });
      }
      setIsDrawing(false);
      setStartPoint(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !startPoint) return;
    const pt = getCanvasCoordinates(e);

    if (currentTool === 'rectangle' || currentTool === 'mosaic') {
      const x = Math.min(startPoint.x, pt.x);
      const y = Math.min(startPoint.y, pt.y);
      const width = Math.abs(pt.x - startPoint.x);
      const height = Math.abs(pt.y - startPoint.y);
      setPreviewRect({ x, y, width, height });
    } else if (currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'eraser') {
      setCurrentPoints(prev => [...prev, pt]);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;

    if ((currentTool === 'rectangle' || currentTool === 'mosaic') && previewRect) {
      if (previewRect.width > 2 && previewRect.height > 2) {
        onAddShape({
          id: String(Date.now()),
          type: currentTool,
          color: currentColor,
          strokeWidth,
          rect: previewRect,
          mosaicBlockSize: currentTool === 'mosaic' ? 12 : undefined,
        });
      }
    } else if ((currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'eraser') && currentPoints.length > 1) {
      onAddShape({
        id: String(Date.now()),
        type: currentTool,
        color: currentColor,
        strokeWidth,
        points: currentPoints,
      });
    }

    setIsDrawing(false);
    setStartPoint(null);
    setPreviewRect(null);
    setCurrentPoints([]);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full bg-slate-950 flex items-center justify-center overflow-auto p-4 select-none"
    >
      {/* Hidden base image for loading onto canvas */}
      {!isPdf && (
        <img
          ref={baseImageRef}
          src={imageUrl}
          alt="viewer"
          className="hidden"
          crossOrigin="anonymous"
          onLoad={() => redrawCanvas()}
        />
      )}

      {/* PDF Loading indicator */}
      {isPdf && isPdfLoading && (
        <div className="absolute inset-0 z-40 bg-slate-950/70 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-4 border-sky-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium text-slate-200">PDFをレンダリング中...</span>
        </div>
      )}

      {/* Main Canvas (Base Image + Drawing Layers) */}

      <div
        className="transition-transform duration-75 relative shadow-2xl"
        style={{
          transform: `scale(${scale}) rotate(${rotation}deg)`,
          transformOrigin: 'center center',
        }}
      >
        <canvas
          ref={canvasRef}
          width={imageSize.width}
          height={imageSize.height}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`max-w-none block ${
            currentTool === 'select'
              ? 'cursor-default'
              : currentTool === 'text'
              ? 'cursor-text'
              : 'cursor-crosshair'
          }`}
          style={{
            maxWidth: 'calc(100vw - 120px)',
            maxHeight: 'calc(100vh - 120px)',
            objectFit: 'contain',
          }}
        />
      </div>

      {/* Big Overlay Navigation Arrow: PREVIOUS (Left side) */}
      <button
        onClick={e => {
          e.stopPropagation();
          onPrev();
        }}
        title="前の画像へ (← キー)"
        className="absolute left-2 top-1/2 -translate-y-1/2 w-14 h-28 rounded-2xl bg-slate-900/40 hover:bg-slate-900/90 active:bg-sky-600/90 text-white/50 hover:text-white flex items-center justify-center backdrop-blur-sm transition-all duration-150 group z-30 cursor-pointer shadow-lg hover:scale-105"
      >
        <ChevronLeft className="w-10 h-10 group-hover:-translate-x-1 transition-transform" />
      </button>

      {/* Big Overlay Navigation Arrow: NEXT (Right side) */}
      <button
        onClick={e => {
          e.stopPropagation();
          onNext();
        }}
        title="次の画像へ (→ キー)"
        className="absolute right-2 top-1/2 -translate-y-1/2 w-14 h-28 rounded-2xl bg-slate-900/40 hover:bg-slate-900/90 active:bg-sky-600/90 text-white/50 hover:text-white flex items-center justify-center backdrop-blur-sm transition-all duration-150 group z-30 cursor-pointer shadow-lg hover:scale-105"
      >
        <ChevronRight className="w-10 h-10 group-hover:translate-x-1 transition-transform" />
      </button>
    </div>
  );
};
