import { describe, it, expect } from 'vitest';
import {
  initHistory,
  pushHistory,
  undoHistory,
  redoHistory,
  canUndo,
  canRedo,
} from '../utils/history';
import { DrawShape } from '../types';

describe('History Management (Undo/Redo)', () => {
  const dummyShape1: DrawShape = {
    id: '1',
    type: 'rectangle',
    color: '#000000',
    strokeWidth: 1,
    rect: { x: 10, y: 10, width: 50, height: 50 },
  };

  const dummyShape2: DrawShape = {
    id: '2',
    type: 'pen',
    color: '#ff0000',
    strokeWidth: 3,
    points: [{ x: 0, y: 0 }, { x: 10, y: 10 }],
  };

  it('initializes with empty history state', () => {
    const history = initHistory();
    expect(history.past).toEqual([]);
    expect(history.present).toEqual([]);
    expect(history.future).toEqual([]);
    expect(canUndo(history)).toBe(false);
    expect(canRedo(history)).toBe(false);
  });

  it('pushes new shape state immutably', () => {
    const initial = initHistory();
    const next = pushHistory(initial, [dummyShape1]);

    expect(next.past).toEqual([[]]);
    expect(next.present).toEqual([dummyShape1]);
    expect(next.future).toEqual([]);
    expect(canUndo(next)).toBe(true);
    expect(canRedo(next)).toBe(false);
    // Immutability check
    expect(initial.present).toEqual([]);
  });

  it('handles undo correctly', () => {
    let state = initHistory();
    state = pushHistory(state, [dummyShape1]);
    state = pushHistory(state, [dummyShape1, dummyShape2]);

    expect(state.present).toHaveLength(2);

    const undone = undoHistory(state);
    expect(undone.present).toEqual([dummyShape1]);
    expect(undone.future).toEqual([[dummyShape1, dummyShape2]]);
    expect(canUndo(undone)).toBe(true);
    expect(canRedo(undone)).toBe(true);

    const undoneAgain = undoHistory(undone);
    expect(undoneAgain.present).toEqual([]);
    expect(canUndo(undoneAgain)).toBe(false);
    expect(canRedo(undoneAgain)).toBe(true);
  });

  it('handles redo correctly', () => {
    let state = initHistory();
    state = pushHistory(state, [dummyShape1]);
    state = undoHistory(state);

    expect(state.present).toEqual([]);
    const redone = redoHistory(state);
    expect(redone.present).toEqual([dummyShape1]);
    expect(canRedo(redone)).toBe(false);
    expect(canUndo(redone)).toBe(true);
  });

  it('clears future on new push after undo', () => {
    let state = initHistory();
    state = pushHistory(state, [dummyShape1]);
    state = undoHistory(state);
    expect(canRedo(state)).toBe(true);

    const newPush = pushHistory(state, [dummyShape2]);
    expect(newPush.present).toEqual([dummyShape2]);
    expect(newPush.future).toEqual([]);
    expect(canRedo(newPush)).toBe(false);
  });

  it('does nothing when undo/redo is not possible', () => {
    const initial = initHistory();
    expect(undoHistory(initial)).toEqual(initial);
    expect(redoHistory(initial)).toEqual(initial);
  });
});
