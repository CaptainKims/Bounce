import {
  degreesToRadians,
  transformOriginFromCenter,
} from "../physics/coordinates/coordinate-converter";
import {
  figmaCenterFromOrigin,
  figmaOriginFromCenter,
  figmaRotationFromTransform,
  transformLocalPoint,
} from "../physics/coordinates/figma-transform";

/** Sorted keyframe with timeline position in seconds and numeric value. */
export interface MotionDeltaKeyframe {
  timelinePosition: number;
  value: number;
  /** Outgoing easing toward the next keyframe. Defaults to linear when omitted. */
  easing?: "HOLD" | "LINEAR";
}

export type MotionKeyframeOperation = "SET" | "OFFSET" | "SCALE";

export interface MotionPropertyTrack {
  operation: MotionKeyframeOperation;
  keyframes: MotionDeltaKeyframe[];
}

/** Resolved Motion binding for one property (base + composed tracks). */
export interface MotionPropertyBinding {
  baseValue: number;
  tracks: MotionPropertyTrack[];
}

export interface MotionPropertyTracks {
  translationX: MotionPropertyBinding;
  translationY: MotionPropertyBinding;
  rotation: MotionPropertyBinding;
  /** Whether tracks came from composed `animations` or `manualKeyframeTracks`. */
  source: "animations" | "manual";
}

/** @deprecated Use {@link MotionPropertyTracks} — kept for tests. */
export interface MotionDeltaTracks {
  translationX: MotionDeltaKeyframe[];
  translationY: MotionDeltaKeyframe[];
  rotation: MotionDeltaKeyframe[];
}

const EMPTY_BINDING: MotionPropertyBinding = { baseValue: 0, tracks: [] };

export function emptyMotionPropertyTracks(
  source: MotionPropertyTracks["source"] = "manual",
): MotionPropertyTracks {
  return {
    translationX: { ...EMPTY_BINDING, tracks: [] },
    translationY: { ...EMPTY_BINDING, tracks: [] },
    rotation: { ...EMPTY_BINDING, tracks: [] },
    source,
  };
}

export function resolvedFigmaRotationDegrees(
  geometry: CenterPoseGeometry,
  tracks: MotionPropertyTracks,
  timeSeconds: number,
): number {
  const rotationAtZero = sampleMotionProperty(tracks.rotation, 0);
  const rotationAtTime = sampleMotionProperty(tracks.rotation, timeSeconds);
  if (geometry.shape === "circle") {
    return geometry.rotationDegrees;
  }
  return geometry.rotationDegrees + (rotationAtTime - rotationAtZero);
}

/** Sample keyframe values with HOLD semantics (no base value). */
export function sampleHoldKeyframeValues(
  keyframes: readonly MotionDeltaKeyframe[],
  timeSeconds: number,
): number {
  return sampleInterpolatedKeyframeValues(keyframes, timeSeconds, "HOLD");
}

/**
 * Sample authored Motion keyframes. Uses linear interpolation between keys unless
 * the outgoing easing is HOLD (matches Figma Motion preview for typical tracks).
 */
export function sampleInterpolatedKeyframeValues(
  keyframes: readonly MotionDeltaKeyframe[],
  timeSeconds: number,
  defaultEasing: "HOLD" | "LINEAR" = "LINEAR",
): number {
  if (keyframes.length === 0) {
    return 0;
  }

  const sorted = [...keyframes].sort(
    (a, b) => a.timelinePosition - b.timelinePosition,
  );

  if (timeSeconds <= sorted[0]!.timelinePosition) {
    return sorted[0]!.value;
  }

  const last = sorted[sorted.length - 1]!;
  if (timeSeconds >= last.timelinePosition) {
    return last.value;
  }

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const current = sorted[i]!;
    const next = sorted[i + 1]!;
    if (timeSeconds < current.timelinePosition || timeSeconds > next.timelinePosition) {
      continue;
    }

    const easing = current.easing ?? defaultEasing;
    if (easing === "HOLD") {
      return current.value;
    }

    const span = next.timelinePosition - current.timelinePosition;
    if (span <= 0) {
      return next.value;
    }

    const alpha = (timeSeconds - current.timelinePosition) / span;
    return current.value + (next.value - current.value) * alpha;
  }

  return last.value;
}

/** Sample a delta track with HOLD easing (value holds until next keyframe). */
export function sampleHoldTrack(
  keyframes: readonly MotionDeltaKeyframe[],
  baseValue: number,
  timeSeconds: number,
): number {
  if (keyframes.length === 0) {
    return baseValue;
  }

  return baseValue + sampleHoldKeyframeValues(keyframes, timeSeconds);
}

/** Sample a Motion property composed from base value and SET/OFFSET/SCALE tracks. */
export function sampleMotionProperty(
  binding: MotionPropertyBinding,
  timeSeconds: number,
): number {
  let value = binding.baseValue;

  for (const track of binding.tracks) {
    if (track.keyframes.length === 0) {
      continue;
    }

    const sampled = sampleInterpolatedKeyframeValues(track.keyframes, timeSeconds);
    switch (track.operation) {
      case "SET":
        value = sampled;
        break;
      case "OFFSET":
        value += sampled;
        break;
      case "SCALE":
        value *= sampled;
        break;
      default:
        break;
    }
  }

  return value;
}

export function motionPropertyBindingHasKeyframes(
  binding: MotionPropertyBinding,
): boolean {
  return binding.tracks.some((track) => track.keyframes.length > 0);
}

export interface CenterPoseGeometry {
  centerX: number;
  centerY: number;
  /** Figma relativeTransform translation (node.x / node.y) at design time. */
  originX: number;
  originY: number;
  rotationDegrees: number;
  width: number;
  height: number;
  shape: "rectangle" | "circle" | "polygon";
}

/** Derives design-time origin from center when node origin is unavailable. */
export function centerPoseGeometryWithOrigin(
  geometry: Omit<CenterPoseGeometry, "originX" | "originY">,
): CenterPoseGeometry {
  const origin = figmaOriginFromCenter(
    { x: geometry.centerX, y: geometry.centerY },
    geometry.width,
    geometry.height,
    geometry.rotationDegrees,
  );

  return {
    ...geometry,
    originX: origin.x,
    originY: origin.y,
  };
}

function designOrigin(geometry: CenterPoseGeometry): { x: number; y: number } {
  return { x: geometry.originX, y: geometry.originY };
}

/** Origin translation delta implied by center-pivot rotation only (no user translation). */
export function rotationOnlyOriginDelta(
  geometry: CenterPoseGeometry,
  rotation: MotionPropertyBinding,
  timeSeconds: number,
): { x: number; y: number } {
  const initialRotation = resolvedFigmaRotationDegrees(geometry, {
    translationX: EMPTY_BINDING,
    translationY: EMPTY_BINDING,
    rotation,
    source: "manual",
  }, 0);
  const rotationAtTime = resolvedFigmaRotationDegrees(geometry, {
    translationX: EMPTY_BINDING,
    translationY: EMPTY_BINDING,
    rotation,
    source: "manual",
  }, timeSeconds);

  const initialOrigin = transformOriginFromCenter(
    { x: geometry.centerX, y: geometry.centerY },
    geometry.width,
    geometry.height,
    initialRotation,
  );
  const originAtTime = transformOriginFromCenter(
    { x: geometry.centerX, y: geometry.centerY },
    geometry.width,
    geometry.height,
    rotationAtTime,
  );

  return {
    x: originAtTime.x - initialOrigin.x,
    y: originAtTime.y - initialOrigin.y,
  };
}

/** True when translation tracks only compensate for center-pivot rotation. */
export function translationIsRotationDerivedOnly(
  geometry: CenterPoseGeometry,
  rotation: MotionPropertyBinding,
  translationX: MotionPropertyBinding,
  translationY: MotionPropertyBinding,
  tolerance = 0.5,
): boolean {
  const times = new Set<number>();
  for (const binding of [rotation, translationX, translationY]) {
    for (const track of binding.tracks) {
      for (const keyframe of track.keyframes) {
        times.add(keyframe.timelinePosition);
      }
    }
  }

  if (times.size === 0) {
    return false;
  }

  const tx0 = sampleMotionProperty(translationX, 0);
  const ty0 = sampleMotionProperty(translationY, 0);

  for (const timeSeconds of times) {
    const expected = rotationOnlyOriginDelta(geometry, rotation, timeSeconds);
    const actual = {
      x: sampleMotionProperty(translationX, timeSeconds) - tx0,
      y: sampleMotionProperty(translationY, timeSeconds) - ty0,
    };

    if (
      Math.abs(actual.x - expected.x) > tolerance ||
      Math.abs(actual.y - expected.y) > tolerance
    ) {
      return false;
    }
  }

  return true;
}

export function resolveKinematicMotionTracks(
  geometry: CenterPoseGeometry,
  tracks: MotionPropertyTracks,
): MotionPropertyTracks {
  const hasTranslation =
    motionPropertyBindingHasKeyframes(tracks.translationX) ||
    motionPropertyBindingHasKeyframes(tracks.translationY);
  const hasRotation = motionPropertyBindingHasKeyframes(tracks.rotation);

  if (
    hasTranslation &&
    hasRotation &&
    translationIsRotationDerivedOnly(
      geometry,
      tracks.rotation,
      tracks.translationX,
      tracks.translationY,
    )
  ) {
    return {
      ...tracks,
      translationX: { ...EMPTY_BINDING, tracks: [] },
      translationY: { ...EMPTY_BINDING, tracks: [] },
    };
  }

  return tracks;
}

export function designTimeCenterPoseGeometry(
  current: CenterPoseGeometry,
  tracks: MotionPropertyTracks,
  playheadSeconds = 0,
): CenterPoseGeometry {
  if (Math.abs(playheadSeconds) <= 0.0001) {
    return current;
  }

  const resolved = resolveKinematicMotionTracks(current, tracks);
  const translationDelta = {
    x:
      sampleMotionProperty(resolved.translationX, playheadSeconds) -
      sampleMotionProperty(resolved.translationX, 0),
    y:
      sampleMotionProperty(resolved.translationY, playheadSeconds) -
      sampleMotionProperty(resolved.translationY, 0),
  };
  const rotationDelta =
    resolvedFigmaRotationDegrees(current, resolved, playheadSeconds) -
    resolvedFigmaRotationDegrees(current, resolved, 0);

  const scrubbedOrigin = {
    x: current.originX - translationDelta.x,
    y: current.originY - translationDelta.y,
  };
  const designRotation = current.rotationDegrees - rotationDelta;
  const designCenter = figmaCenterFromOrigin(
    scrubbedOrigin,
    current.width,
    current.height,
    designRotation,
  );

  return {
    ...current,
    centerX: designCenter.x,
    centerY: designCenter.y,
    originX: scrubbedOrigin.x,
    originY: scrubbedOrigin.y,
    rotationDegrees: designRotation,
  };
}

/** Builds the Figma relativeTransform matrix implied by Motion tracks at time t. */
export function relativeTransformFromMotionProperties(
  geometry: CenterPoseGeometry,
  tracks: MotionPropertyTracks,
  timeSeconds: number,
): Transform {
  const initialRotation = resolvedFigmaRotationDegrees(geometry, tracks, 0);
  const rotationAtZero = sampleMotionProperty(tracks.rotation, 0);
  const rotationAtTime = sampleMotionProperty(tracks.rotation, timeSeconds);
  const figmaRotation =
    geometry.shape === "circle"
      ? initialRotation
      : initialRotation + (rotationAtTime - rotationAtZero);

  const initialOrigin = designOrigin(geometry);

  const translationAtZero = {
    x: sampleMotionProperty(tracks.translationX, 0),
    y: sampleMotionProperty(tracks.translationY, 0),
  };
  const translationAtTime = {
    x: sampleMotionProperty(tracks.translationX, timeSeconds),
    y: sampleMotionProperty(tracks.translationY, timeSeconds),
  };

  const originX = initialOrigin.x + (translationAtTime.x - translationAtZero.x);
  const originY = initialOrigin.y + (translationAtTime.y - translationAtZero.y);

  const radians = degreesToRadians(figmaRotation);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  return [
    [cos, sin, originX],
    [-sin, cos, originY],
  ];
}

function centerFromRelativeTransform(
  transform: Transform,
  width: number,
  height: number,
): { x: number; y: number } {
  return transformLocalPoint(transform, { x: width / 2, y: height / 2 });
}

function rotationFromRelativeTransform(transform: Transform): number {
  return figmaRotationFromTransform(transform);
}

/** Converts Motion translation/rotation at time t into frame-local center pose. */
export function centerPoseFromMotionProperties(
  geometry: CenterPoseGeometry,
  tracks: MotionPropertyTracks,
  timeSeconds: number,
): { centerX: number; centerY: number; rotationDegrees: number } {
  const hasTranslationAnimation =
    motionPropertyBindingHasKeyframes(tracks.translationX) ||
    motionPropertyBindingHasKeyframes(tracks.translationY);
  const hasRotationAnimation = motionPropertyBindingHasKeyframes(tracks.rotation);
  const rotationDegrees = resolvedFigmaRotationDegrees(
    geometry,
    tracks,
    timeSeconds,
  );

  if (hasTranslationAnimation) {
    // Composed `animations` tracks animate transform-origin (relativeTransform
    // translation). Manual separate TRANSLATION_X/Y tracks keyframe parent-space
    // center motion — matching what designers edit in the Motion UI.
    if (tracks.source === "animations") {
      const transform = relativeTransformFromMotionProperties(
        geometry,
        tracks,
        timeSeconds,
      );
      const center = centerFromRelativeTransform(
        transform,
        geometry.width,
        geometry.height,
      );

      return {
        centerX: center.x,
        centerY: center.y,
        rotationDegrees: rotationFromRelativeTransform(transform),
      };
    }

    const translationAtZero = {
      x: sampleMotionProperty(tracks.translationX, 0),
      y: sampleMotionProperty(tracks.translationY, 0),
    };
    const translationAtTime = {
      x: sampleMotionProperty(tracks.translationX, timeSeconds),
      y: sampleMotionProperty(tracks.translationY, timeSeconds),
    };

    return {
      centerX:
        geometry.centerX + (translationAtTime.x - translationAtZero.x),
      centerY:
        geometry.centerY + (translationAtTime.y - translationAtZero.y),
      rotationDegrees,
    };
  }

  if (hasRotationAnimation) {
    return {
      centerX: geometry.centerX,
      centerY: geometry.centerY,
      rotationDegrees,
    };
  }

  return {
    centerX: geometry.centerX,
    centerY: geometry.centerY,
    rotationDegrees: geometry.rotationDegrees,
  };
}

/** Builds evenly spaced kinematic pose samples for the simulation duration. */
export function buildKinematicPoseSamples(
  geometry: CenterPoseGeometry,
  tracks: MotionPropertyTracks,
  durationSeconds: number,
  fps: number,
): Array<{ time: number; centerX: number; centerY: number; rotationDegrees: number }> {
  const stepCount = Math.max(1, Math.round(durationSeconds * fps));
  const samples: Array<{
    time: number;
    centerX: number;
    centerY: number;
    rotationDegrees: number;
  }> = [];

  for (let step = 0; step <= stepCount; step += 1) {
    const time = step / fps;
    samples.push({
      time,
      ...centerPoseFromMotionProperties(geometry, tracks, time),
    });
  }

  return samples;
}

/** @deprecated Use {@link centerPoseFromMotionProperties}. */
export function centerPoseFromMotionDeltas(
  geometry: CenterPoseGeometry,
  tracks: MotionDeltaTracks,
  trackBaseValues: { translationX: number; translationY: number; rotation: number },
  timeSeconds: number,
): { centerX: number; centerY: number; rotationDegrees: number } {
  return centerPoseFromMotionProperties(
    geometry,
    {
      translationX: {
        baseValue: trackBaseValues.translationX,
        tracks: [{ operation: "OFFSET", keyframes: tracks.translationX }],
      },
      translationY: {
        baseValue: trackBaseValues.translationY,
        tracks: [{ operation: "OFFSET", keyframes: tracks.translationY }],
      },
      rotation: {
        baseValue: trackBaseValues.rotation,
        tracks: [{ operation: "OFFSET", keyframes: tracks.rotation }],
      },
      source: "manual",
    },
    timeSeconds,
  );
}
