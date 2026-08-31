import { describe, expect, it } from "vitest";
import {
  loadLayoutSnapshot,
  restoreLayoutSnapshot,
  type LayoutSnapshotV1,
} from "../src/main/persistence/layout-snapshot";
import { ALL_PLUGIN_DATA_KEYS } from "../src/main/persistence/plugin-data";

const identityTransform: Transform = [
  [1, 0, 10],
  [0, 1, 20],
];

function createMockFrame(
  children: SceneNode[],
  pluginData: Record<string, string> = {},
) {
  const store = { ...pluginData };
  return {
    children,
    getPluginData(key: string) {
      return store[key] ?? "";
    },
    setPluginData(key: string, value: string) {
      store[key] = value;
    },
  } as unknown as FrameNode;
}

function createMockChild(overrides?: Partial<{
  id: string;
  type: string;
  width: number;
  height: number;
  relativeTransform: Transform;
}>) {
  const state = {
    id: overrides?.id ?? "child-1",
    type: overrides?.type ?? "RECTANGLE",
    name: "Box",
    width: overrides?.width ?? 100,
    height: overrides?.height ?? 50,
    relativeTransform: overrides?.relativeTransform ?? identityTransform,
    resize(width: number, height: number) {
      state.width = width;
      state.height = height;
    },
  };

  return state as unknown as SceneNode;
}

describe("layout snapshot restore", () => {
  it("restores transform and size from snapshot data", () => {
    const child = createMockChild({
      width: 80,
      height: 40,
    });
    const savedTransform: Transform = [
      [1, 0, 5],
      [0, 1, 15],
    ];
    const snapshot: LayoutSnapshotV1 = {
      version: 1,
      nodes: {
        "child-1": {
          relativeTransform: savedTransform,
          width: 120,
          height: 60,
        },
      },
      timelineDurationSeconds: 2,
    };

    const restored = restoreLayoutSnapshot(
      createMockFrame([child]),
      snapshot,
    );

    expect(restored).toBe(1);
    expect(child.relativeTransform).toEqual(savedTransform);
    expect(child.width).toBe(120);
    expect(child.height).toBe(60);
  });

  it("restores line width with zero height", () => {
    const child = createMockChild({
      type: "LINE",
      width: 50,
      height: 0,
    });
    const snapshot: LayoutSnapshotV1 = {
      version: 1,
      nodes: {
        "child-1": {
          relativeTransform: identityTransform,
          width: 200,
          height: 0,
        },
      },
    };

    restoreLayoutSnapshot(createMockFrame([child]), snapshot);

    expect(child.width).toBe(200);
    expect(child.height).toBe(0);
  });

  it("round-trips timeline duration through plugin data", () => {
    const snapshot: LayoutSnapshotV1 = {
      version: 1,
      nodes: {},
      timelineDurationSeconds: 1.75,
    };
    const frame = createMockFrame([], {
      "layout-snapshot": JSON.stringify(snapshot),
    });

    expect(loadLayoutSnapshot(frame)?.timelineDurationSeconds).toBe(1.75);
  });
});

describe("plugin data keys", () => {
  it("lists every registered plugin-data key for reset cleanup", () => {
    expect(ALL_PLUGIN_DATA_KEYS).toEqual([
      "physics-config",
      "bake-manifest",
      "layout-snapshot",
    ]);
  });
});
