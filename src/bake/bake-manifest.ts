/** Motion property fields written by the physics bake layer. */
export const BAKED_MOTION_FIELDS = [
  "TRANSLATION_X",
  "TRANSLATION_Y",
  "ROTATION",
] as const;

export type BakedMotionField = (typeof BAKED_MOTION_FIELDS)[number];

export interface BakeManifestV1 {
  version: 1;
  sceneFrameId: string;
  /** Figma node id → Motion fields owned by this plugin. */
  tracks: Record<string, BakedMotionField[]>;
}

export function createEmptyBakeManifest(sceneFrameId: string): BakeManifestV1 {
  return {
    version: 1,
    sceneFrameId,
    tracks: {},
  };
}

export function parseBakeManifest(raw: string | null): BakeManifestV1 | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as BakeManifestV1;
    if (parsed.version !== 1 || typeof parsed.sceneFrameId !== "string") {
      return null;
    }
    if (!parsed.tracks || typeof parsed.tracks !== "object") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function serializeBakeManifest(manifest: BakeManifestV1): string {
  return JSON.stringify(manifest);
}
