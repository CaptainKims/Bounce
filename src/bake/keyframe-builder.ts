import type { BodySimulationSamples } from "./simulation-result";

/** Easing applied between physics samples. HOLD preserves sampled values. */
export const BAKE_KEYFRAME_EASING = { type: "HOLD" } as const;

export interface FloatKeyframe {
  timelinePosition: number;
  value: number;
}

export interface BodyMotionTracks {
  bodyId: string;
  figmaNodeId: string;
  shape: "rectangle" | "circle" | "polygon";
  translationX: FloatKeyframe[];
  translationY: FloatKeyframe[];
  rotation: FloatKeyframe[];
}

/**
 * Builds manual Motion tracks for dynamic bodies.
 *
 * Figma manual TRANSLATION_X/Y keyframes animate parent-space center motion
 * (see centerPoseFromMotionProperties). ROTATION is a continuous delta for spin.
 */
export function buildBodyMotionTracks(
  body: BodySimulationSamples,
): BodyMotionTracks {
  const initial = body.samples[0] ?? body.initialTransform;

  return {
    bodyId: body.bodyId,
    figmaNodeId: body.figmaNodeId,
    shape: body.shape,
    translationX: body.samples.map((sample) => ({
      timelinePosition: sample.time,
      value: sample.x - initial.x,
    })),
    translationY: body.samples.map((sample) => ({
      timelinePosition: sample.time,
      value: sample.y - initial.y,
    })),
    rotation: body.samples.map((sample) => ({
      timelinePosition: sample.time,
      value: sample.rotation - initial.rotation,
    })),
  };
}

export function buildMotionTracksForDynamicBodies(
  bodies: Record<string, BodySimulationSamples>,
  dynamicFigmaNodeIds: ReadonlySet<string>,
): BodyMotionTracks[] {
  return Object.values(bodies)
    .filter((body) => dynamicFigmaNodeIds.has(body.figmaNodeId))
    .map(buildBodyMotionTracks);
}
