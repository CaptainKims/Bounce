import type { BodySimulationSamples } from "./simulation-result";
import type { FigmaNodeGeometry } from "../physics/coordinates/types";

/**
 * Aligns simulation samples so t=0 matches the node's current canvas geometry.
 * Motion keyframe offsets are relative to the design-time pose on the frame.
 */
export function rebaseSimulationToNodeGeometry(
  body: BodySimulationSamples,
  geometry: FigmaNodeGeometry,
): BodySimulationSamples {
  const firstSample = body.samples[0];
  if (!firstSample) {
    return {
      ...body,
      initialTransform: {
        time: 0,
        x: geometry.center.x,
        y: geometry.center.y,
        rotation: geometry.rotationDegrees,
      },
    };
  }

  const deltaX = geometry.center.x - firstSample.x;
  const deltaY = geometry.center.y - firstSample.y;
  const deltaRotation = geometry.rotationDegrees - firstSample.rotation;

  const rebasedSamples = body.samples.map((sample) => ({
    ...sample,
    x: sample.x + deltaX,
    y: sample.y + deltaY,
    rotation: sample.rotation + deltaRotation,
  }));

  return {
    ...body,
    initialTransform: rebasedSamples[0] ?? {
      time: 0,
      x: geometry.center.x,
      y: geometry.center.y,
      rotation: geometry.rotationDegrees,
    },
    samples: rebasedSamples,
  };
}
