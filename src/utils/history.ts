import { EditorHistoryState, DrawShape } from '../types';

export function initHistory(): EditorHistoryState {
  return {
    past: [],
    present: [],
    future: [],
  };
}

export function pushHistory(
  state: EditorHistoryState,
  newPresent: DrawShape[]
): EditorHistoryState {
  return {
    past: [...state.past, state.present],
    present: [...newPresent],
    future: [],
  };
}

export function undoHistory(state: EditorHistoryState): EditorHistoryState {
  if (state.past.length === 0) {
    return state;
  }

  const previous = state.past[state.past.length - 1];
  const newPast = state.past.slice(0, state.past.length - 1);

  return {
    past: newPast,
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory(state: EditorHistoryState): EditorHistoryState {
  if (state.future.length === 0) {
    return state;
  }

  const next = state.future[0];
  const newFuture = state.future.slice(1);

  return {
    past: [...state.past, state.present],
    present: next,
    future: newFuture,
  };
}

export function canUndo(state: EditorHistoryState): boolean {
  return state.past.length > 0;
}

export function canRedo(state: EditorHistoryState): boolean {
  return state.future.length > 0;
}
