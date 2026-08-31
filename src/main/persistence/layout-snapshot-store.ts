import {
  createLayoutSnapshot,
  loadLayoutSnapshot,
  restoreLayoutSnapshot,
  saveLayoutSnapshot,
  clearLayoutSnapshot,
} from "./layout-snapshot";

export function captureAndSaveLayoutSnapshot(frame: FrameNode): void {
  saveLayoutSnapshot(frame, createLayoutSnapshot(frame));
}

export function restoreSavedLayoutSnapshot(frame: FrameNode): number {
  const snapshot = loadLayoutSnapshot(frame);
  if (!snapshot) {
    return 0;
  }

  return restoreLayoutSnapshot(frame, snapshot);
}

export { clearLayoutSnapshot, createLayoutSnapshot, loadLayoutSnapshot };
