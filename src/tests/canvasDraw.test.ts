import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  drawShapeOnCanvas,
  applyMosaicEffect,
  drawAllShapes,
} from '../utils/canvasDraw';
import { DrawShape } from '../types';

describe('Canvas Drawing Utilities', () => {
  let mockCtx: any;

  beforeEach(() => {
    mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      getImageData: vi.fn(() => ({
        data: new Uint8ClampedArray(100 * 100 * 4),
        width: 100,
        height: 100,
      })),
      putImageData: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      font: '',
    };
  });

  it('draws a rectangle with fill', () => {
    const shape: DrawShape = {
      id: 'rect1',
      type: 'rectangle',
      color: '#000000',
      strokeWidth: 2,
      rect: { x: 10, y: 20, width: 100, height: 50 },
    };

    drawShapeOnCanvas(mockCtx, shape);

    expect(mockCtx.save).toHaveBeenCalled();
    expect(mockCtx.fillStyle).toBe('#000000');
    expect(mockCtx.fillRect).toHaveBeenCalledWith(10, 20, 100, 50);
    expect(mockCtx.restore).toHaveBeenCalled();
  });

  it('draws pen path with points', () => {
    const shape: DrawShape = {
      id: 'pen1',
      type: 'pen',
      color: '#ff0000',
      strokeWidth: 4,
      points: [
        { x: 10, y: 10 },
        { x: 20, y: 25 },
        { x: 30, y: 40 },
      ],
    };

    drawShapeOnCanvas(mockCtx, shape);

    expect(mockCtx.save).toHaveBeenCalled();
    expect(mockCtx.beginPath).toHaveBeenCalled();
    expect(mockCtx.moveTo).toHaveBeenCalledWith(10, 10);
    expect(mockCtx.lineTo).toHaveBeenCalledWith(20, 25);
    expect(mockCtx.lineTo).toHaveBeenCalledWith(30, 40);
    expect(mockCtx.stroke).toHaveBeenCalled();
    expect(mockCtx.restore).toHaveBeenCalled();
  });

  it('draws highlighter with transparency', () => {
    const shape: DrawShape = {
      id: 'high1',
      type: 'highlighter',
      color: '#ffff00',
      strokeWidth: 20,
      points: [
        { x: 0, y: 0 },
        { x: 50, y: 0 },
      ],
    };

    drawShapeOnCanvas(mockCtx, shape);

    expect(mockCtx.globalAlpha).toBe(0.4);
    expect(mockCtx.stroke).toHaveBeenCalled();
  });

  it('draws text correctly', () => {
    const shape: DrawShape = {
      id: 'text1',
      type: 'text',
      color: '#ffffff',
      strokeWidth: 1,
      text: 'SECRET INFO',
      fontSize: 18,
      rect: { x: 50, y: 80, width: 0, height: 0 },
    };

    drawShapeOnCanvas(mockCtx, shape);

    expect(mockCtx.fillText).toHaveBeenCalledWith('SECRET INFO', 50, 80);
  });

  it('applies mosaic effect to designated rect', () => {
    const shape: DrawShape = {
      id: 'mos1',
      type: 'mosaic',
      color: '',
      strokeWidth: 1,
      rect: { x: 0, y: 0, width: 20, height: 20 },
      mosaicBlockSize: 8,
    };

    applyMosaicEffect(mockCtx, shape.rect!, 8);

    expect(mockCtx.getImageData).toHaveBeenCalledWith(0, 0, 20, 20);
    expect(mockCtx.putImageData).toHaveBeenCalled();
  });

  it('draws eraser with destination-out operation', () => {
    const shape: DrawShape = {
      id: 'eraser1',
      type: 'eraser',
      color: '',
      strokeWidth: 20,
      points: [
        { x: 10, y: 10 },
        { x: 30, y: 30 },
      ],
    };

    drawShapeOnCanvas(mockCtx, shape);

    expect(mockCtx.globalCompositeOperation).toBe('destination-out');
    expect(mockCtx.stroke).toHaveBeenCalled();
  });

  it('handles invalid shapes gracefully without error', () => {
    const emptyRect: DrawShape = {
      id: 'emptyRect',
      type: 'rectangle',
      color: '#000',
      strokeWidth: 1,
    };
    const emptyPoints: DrawShape = {
      id: 'emptyPoints',
      type: 'pen',
      color: '#000',
      strokeWidth: 1,
      points: [{ x: 1, y: 1 }], // less than 2
    };

    expect(() => drawShapeOnCanvas(mockCtx, emptyRect)).not.toThrow();
    expect(() => drawShapeOnCanvas(mockCtx, emptyPoints)).not.toThrow();
  });

  it('draws all shapes in order', () => {

    const shapes: DrawShape[] = [
      {
        id: '1',
        type: 'rectangle',
        color: '#000',
        strokeWidth: 1,
        rect: { x: 0, y: 0, width: 10, height: 10 },
      },
      {
        id: '2',
        type: 'text',
        color: '#fff',
        strokeWidth: 1,
        text: 'hello',
        rect: { x: 5, y: 5, width: 0, height: 0 },
      },
    ];

    drawAllShapes(mockCtx, shapes);

    expect(mockCtx.fillRect).toHaveBeenCalled();
    expect(mockCtx.fillText).toHaveBeenCalled();
  });
});
