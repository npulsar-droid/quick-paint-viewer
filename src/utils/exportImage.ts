import { DrawShape } from '../types';
import { drawAllShapes } from './canvasDraw';

export async function exportCombinedCanvas(
  baseImage: HTMLImageElement | HTMLCanvasElement,
  shapes: DrawShape[]
): Promise<Blob> {
  const exportCanvas = document.createElement('canvas');
  const naturalW =
    'naturalWidth' in baseImage && baseImage.naturalWidth > 0
      ? baseImage.naturalWidth
      : baseImage.width;
  const naturalH =
    'naturalHeight' in baseImage && baseImage.naturalHeight > 0
      ? baseImage.naturalHeight
      : baseImage.height;
  exportCanvas.width = naturalW;
  exportCanvas.height = naturalH;

  const ctx = exportCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create canvas context');
  }

  // Draw background image/canvas
  ctx.drawImage(baseImage, 0, 0);

  // Draw all user edits
  drawAllShapes(ctx, shapes);

  return new Promise((resolve, reject) => {
    exportCanvas.toBlob(blob => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Canvas toBlob failed'));
      }
    }, 'image/png');
  });
}

export function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error || new Error('Failed to read blob'));
    reader.readAsArrayBuffer(blob);
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
