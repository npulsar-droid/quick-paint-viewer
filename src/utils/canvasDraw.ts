import { DrawShape } from '../types';

export function applyMosaicEffect(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; width: number; height: number },
  blockSize: number = 10
): void {
  const rx = Math.round(rect.x);
  const ry = Math.round(rect.y);
  const rw = Math.round(rect.width);
  const rh = Math.round(rect.height);

  if (rw <= 0 || rh <= 0) return;

  const imageData = ctx.getImageData(rx, ry, rw, rh);
  const data = imageData.data;

  for (let y = 0; y < rh; y += blockSize) {
    for (let x = 0; x < rw; x += blockSize) {
      // Calculate average color in the block
      let totalR = 0;
      let totalG = 0;
      let totalB = 0;
      let totalA = 0;
      let count = 0;

      for (let by = 0; by < blockSize && y + by < rh; by++) {
        for (let bx = 0; bx < blockSize && x + bx < rw; bx++) {
          const index = ((y + by) * rw + (x + bx)) * 4;
          totalR += data[index];
          totalG += data[index + 1];
          totalB += data[index + 2];
          totalA += data[index + 3];
          count++;
        }
      }

      if (count === 0) continue;
      const avgR = Math.round(totalR / count);
      const avgG = Math.round(totalG / count);
      const avgB = Math.round(totalB / count);
      const avgA = Math.round(totalA / count);

      // Fill the block with average color
      for (let by = 0; by < blockSize && y + by < rh; by++) {
        for (let bx = 0; bx < blockSize && x + bx < rw; bx++) {
          const index = ((y + by) * rw + (x + bx)) * 4;
          data[index] = avgR;
          data[index + 1] = avgG;
          data[index + 2] = avgB;
          data[index + 3] = avgA;
        }
      }
    }
  }

  ctx.putImageData(imageData, rx, ry);
}

export function drawShapeOnCanvas(
  ctx: CanvasRenderingContext2D,
  shape: DrawShape
): void {
  ctx.save();

  switch (shape.type) {
    case 'rectangle': {
      if (!shape.rect) break;
      ctx.fillStyle = shape.color;
      ctx.fillRect(
        shape.rect.x,
        shape.rect.y,
        shape.rect.width,
        shape.rect.height
      );
      break;
    }

    case 'mosaic': {
      if (!shape.rect) break;
      applyMosaicEffect(ctx, shape.rect, shape.mosaicBlockSize || 10);
      break;
    }

    case 'pen': {
      if (!shape.points || shape.points.length < 2) break;
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = shape.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(shape.points[0].x, shape.points[0].y);
      for (let i = 1; i < shape.points.length; i++) {
        ctx.lineTo(shape.points[i].x, shape.points[i].y);
      }
      ctx.stroke();
      break;
    }

    case 'highlighter': {
      if (!shape.points || shape.points.length < 2) break;
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = shape.strokeWidth;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(shape.points[0].x, shape.points[0].y);
      for (let i = 1; i < shape.points.length; i++) {
        ctx.lineTo(shape.points[i].x, shape.points[i].y);
      }
      ctx.stroke();
      break;
    }

    case 'text': {
      if (!shape.text || !shape.rect) break;
      ctx.fillStyle = shape.color;
      ctx.font = `${shape.fontSize || 16}px sans-serif`;
      ctx.fillText(shape.text, shape.rect.x, shape.rect.y);
      break;
    }

    case 'eraser': {
      if (!shape.points || shape.points.length < 2) break;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = shape.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(shape.points[0].x, shape.points[0].y);
      for (let i = 1; i < shape.points.length; i++) {
        ctx.lineTo(shape.points[i].x, shape.points[i].y);
      }
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawAllShapes(
  ctx: CanvasRenderingContext2D,
  shapes: DrawShape[]
): void {
  for (const shape of shapes) {
    drawShapeOnCanvas(ctx, shape);
  }
}
