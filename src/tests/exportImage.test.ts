import { describe, it, expect, vi } from 'vitest';
import { exportCombinedCanvas, downloadBlob } from '../utils/exportImage';
import { DrawShape } from '../types';

describe('exportImage utility', () => {
  it('combines canvas and returns a blob', async () => {
    const mockCanvas = document.createElement('canvas');
    mockCanvas.width = 100;
    mockCanvas.height = 100;

    // Mock toBlob
    const mockBlob = new Blob(['test-image'], { type: 'image/png' });
    mockCanvas.toBlob = vi.fn((callback: any) => {
      callback(mockBlob);
    });

    const shapes: DrawShape[] = [
      {
        id: '1',
        type: 'rectangle',
        color: '#000',
        strokeWidth: 1,
        rect: { x: 0, y: 0, width: 20, height: 20 },
      },
    ];

    const result = await exportCombinedCanvas(mockCanvas, shapes);
    expect(result).toBeInstanceOf(Blob);
  });


  it('triggers download for a blob', () => {
    const mockBlob = new Blob(['data'], { type: 'image/png' });
    const appendSpy = vi.spyOn(document.body, 'appendChild');
    const removeSpy = vi.spyOn(document.body, 'removeChild');

    // Mock createObjectURL & revokeObjectURL
    global.URL.createObjectURL = vi.fn(() => 'blob:test-url');
    global.URL.revokeObjectURL = vi.fn();

    downloadBlob(mockBlob, 'test_output.png');

    expect(appendSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();
    expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-url');
  });
});
