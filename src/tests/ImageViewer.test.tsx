import React, { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ImageViewer } from '../components/ImageViewer';

describe('ImageViewer component', () => {
  it('renders canvas and navigation arrows', () => {
    const onNext = vi.fn();
    const onPrev = vi.fn();
    const onAddShape = vi.fn();
    const canvasRef = createRef<HTMLCanvasElement>();
    const baseImageRef = createRef<HTMLImageElement>();

    render(
      <ImageViewer
        imageUrl="blob:test"
        currentTool="rectangle"
        currentColor="#000000"
        strokeWidth={4}
        shapes={[]}
        onAddShape={onAddShape}
        onNext={onNext}
        onPrev={onPrev}
        hasNext={true}
        hasPrev={true}
        scale={1}
        rotation={0}
        canvasRef={canvasRef}
        baseImageRef={baseImageRef}
      />
    );

    // Navigation arrows
    const nextArrow = screen.getByTitle(/次の画像へ/i);
    const prevArrow = screen.getByTitle(/前の画像へ/i);

    expect(nextArrow).toBeInTheDocument();
    expect(prevArrow).toBeInTheDocument();

    fireEvent.click(nextArrow);
    expect(onNext).toHaveBeenCalled();

    fireEvent.click(prevArrow);
    expect(onPrev).toHaveBeenCalled();
  });

  it('triggers drawing events on canvas', () => {
    const onAddShape = vi.fn();
    const canvasRef = createRef<HTMLCanvasElement>();
    const baseImageRef = createRef<HTMLImageElement>();

    const { container } = render(
      <ImageViewer
        imageUrl="blob:test"
        currentTool="rectangle"
        currentColor="#000000"
        strokeWidth={4}
        shapes={[]}
        onAddShape={onAddShape}
        onNext={vi.fn()}
        onPrev={vi.fn()}
        hasNext={true}
        hasPrev={true}
        scale={1}
        rotation={0}
        canvasRef={canvasRef}
        baseImageRef={baseImageRef}
      />
    );

    const canvas = container.querySelector('canvas');
    expect(canvas).not.toBeNull();

    if (canvas) {
      // Mock getBoundingClientRect
      canvas.getBoundingClientRect = vi.fn(() => ({
        left: 0,
        top: 0,
        width: 800,
        height: 600,
        right: 800,
        bottom: 600,
        x: 0,
        y: 0,
        toJSON: () => {},
      }));

      // Mouse drag for rectangle
      fireEvent.mouseDown(canvas, { clientX: 10, clientY: 10 });
      fireEvent.mouseMove(canvas, { clientX: 100, clientY: 80 });
      fireEvent.mouseUp(canvas);

      expect(onAddShape).toHaveBeenCalled();
    }
  });
});
