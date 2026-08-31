import { COLLIDER_DEBUG_LAYER_NAME } from "../figma/collider-debug-overlay";
import { PLUGIN_DATA_KEYS } from "../../shared/constants";

export interface NodeLayoutSnapshot {
  relativeTransform: Transform;
  width: number;
  height: number;
}

export interface LayoutSnapshotV1 {
  version: 1;
  nodes: Record<string, NodeLayoutSnapshot>;
  /** Frame Motion timeline duration captured before the first bake. */
  timelineDurationSeconds?: number;
}

export function readFrameTimelineDuration(frame: FrameNode): number | undefined {
  if (!("timelines" in frame)) {
    return undefined;
  }

  const [timeline] = frame.timelines;
  return timeline?.duration;
}

export function createLayoutSnapshot(frame: FrameNode): LayoutSnapshotV1 {
  const nodes: Record<string, NodeLayoutSnapshot> = {};

  for (const child of frame.children) {
    if (child.name === COLLIDER_DEBUG_LAYER_NAME) {
      continue;
    }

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
    timelineDurationSeconds: readFrameTimelineDuration(frame),
  };
}

function restoreNodeLayout(child: SceneNode, saved: NodeLayoutSnapshot): boolean {
  if (!("relativeTransform" in child)) {
    return false;
  }

  child.relativeTransform = saved.relativeTransform;

  if ("resize" in child && typeof child.resize === "function") {
    if (child.type === "LINE") {
      child.resize(saved.width, 0);
    } else {
      child.resize(saved.width, saved.height);
    }
  }

  return true;
}

export function restoreTimelineDuration(
  frame: FrameNode,
  durationSeconds: number | undefined,
): boolean {
  if (durationSeconds === undefined) {
    return false;
  }

  if (!("setTimelineDuration" in frame) || !("timelines" in frame)) {
    return false;
  }

  const [timeline] = frame.timelines;
  if (!timeline) {
    return false;
  }

  frame.setTimelineDuration(timeline.id, durationSeconds);
  return true;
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

    if (restoreNodeLayout(child, saved)) {
      restoredCount += 1;
    }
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
