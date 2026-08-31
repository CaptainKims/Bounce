import { PLUGIN_DATA_KEYS } from "../../shared/constants";

export interface NodeLayoutSnapshot {
  relativeTransform: Transform;
  width: number;
  height: number;
}

export interface LayoutSnapshotV1 {
  version: 1;
  nodes: Record<string, NodeLayoutSnapshot>;
}

export function createLayoutSnapshot(frame: FrameNode): LayoutSnapshotV1 {
  const nodes: Record<string, NodeLayoutSnapshot> = {};

  for (const child of frame.children) {
    if (!("relativeTransform" in child) || !("width" in child) || !("height" in child)) {
      continue;
    }

    nodes[child.id] = {
      relativeTransform: child.relativeTransform,
      width: child.width,
      height: child.height,
    };
  }

  return {
    version: 1,
    nodes,
  };
}

export function restoreLayoutSnapshot(
  frame: FrameNode,
  snapshot: LayoutSnapshotV1,
): number {
  let restoredCount = 0;

  for (const child of frame.children) {
    const saved = snapshot.nodes[child.id];
    if (!saved || !("relativeTransform" in child)) {
      continue;
    }

    child.relativeTransform = saved.relativeTransform;
    restoredCount += 1;
  }

  return restoredCount;
}

export function loadLayoutSnapshot(frame: FrameNode): LayoutSnapshotV1 | null {
  const raw = frame.getPluginData(PLUGIN_DATA_KEYS.layoutSnapshot);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as LayoutSnapshotV1;
    if (parsed.version !== 1 || typeof parsed.nodes !== "object") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLayoutSnapshot(
  frame: FrameNode,
  snapshot: LayoutSnapshotV1,
): void {
  frame.setPluginData(PLUGIN_DATA_KEYS.layoutSnapshot, JSON.stringify(snapshot));
}

export function clearLayoutSnapshot(frame: FrameNode): void {
  frame.setPluginData(PLUGIN_DATA_KEYS.layoutSnapshot, "");
}
