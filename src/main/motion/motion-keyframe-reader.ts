import {
  buildKinematicPoseSamples,
  designTimeCenterPoseGeometry,
  emptyMotionPropertyTracks,
  motionPropertyBindingHasKeyframes,
  resolveKinematicMotionTracks,
  type CenterPoseGeometry,
  type MotionDeltaKeyframe,
  type MotionPropertyBinding,
  type MotionPropertyTracks,
} from "../../motion/motion-keyframe-math";
import type { KinematicPoseSample } from "../../physics/simulation/simulation-scene";

type MotionCapableNode = SceneNode & {
  manualKeyframeTracks: MotionNodeMixin["manualKeyframeTracks"];
  animations: MotionNodeMixin["animations"];
};

function isMotionCapableNode(node: SceneNode): node is MotionCapableNode {
  return "manualKeyframeTracks" in node && "animations" in node;
}

function floatBaseValue(
  binding: { baseValue: KeyframeValue } | undefined,
): number {
  if (!binding?.baseValue || binding.baseValue.type !== "FLOAT") {
    return 0;
  }
  return binding.baseValue.value;
}

function readEasing(
  easing: MotionEasing | VariableAlias | undefined,
): "HOLD" | "LINEAR" {
  if (
    easing &&
    typeof easing === "object" &&
    "type" in easing &&
    easing.type === "HOLD"
  ) {
    return "HOLD";
  }
  return "LINEAR";
}

function readFloatKeyframes(
  keyframes: ReadonlyArray<{
    timelinePosition: number;
    value: KeyframeValue;
    easing?: MotionEasing | VariableAlias;
  }>,
): MotionDeltaKeyframe[] {
  return keyframes
    .filter(
      (
        keyframe,
      ): keyframe is {
        timelinePosition: number;
        value: { type: "FLOAT"; value: number };
        easing?: MotionEasing | VariableAlias;
      } => keyframe.value.type === "FLOAT",
    )
    .map((keyframe) => ({
      timelinePosition: keyframe.timelinePosition,
      value: keyframe.value.value,
      easing: readEasing(keyframe.easing),
    }));
}

function readVectorKeyframes(
  keyframes: ReadonlyArray<{
    timelinePosition: number;
    value: KeyframeValue;
    easing?: MotionEasing | VariableAlias;
  }>,
): { x: MotionDeltaKeyframe[]; y: MotionDeltaKeyframe[] } {
  const x: MotionDeltaKeyframe[] = [];
  const y: MotionDeltaKeyframe[] = [];

  for (const keyframe of keyframes) {
    if (keyframe.value.type !== "VECTOR") {
      continue;
    }
    const easing = readEasing(keyframe.easing);
    x.push({
      timelinePosition: keyframe.timelinePosition,
      value: keyframe.value.value.x,
      easing,
    });
    y.push({
      timelinePosition: keyframe.timelinePosition,
      value: keyframe.value.value.y,
      easing,
    });
  }

  return { x, y };
}

function vectorBaseValue(
  binding: { baseValue: KeyframeValue } | undefined,
): { x: number; y: number } {
  if (!binding?.baseValue || binding.baseValue.type !== "VECTOR") {
    return { x: 0, y: 0 };
  }
  return { x: binding.baseValue.value.x, y: binding.baseValue.value.y };
}

function fromManualBinding(
  binding: ManualKeyframeBinding | undefined,
): MotionPropertyBinding {
  if (!binding) {
    return { baseValue: 0, tracks: [] };
  }

  const keyframes = readFloatKeyframes(binding.keyframes);
  if (keyframes.length === 0) {
    return { baseValue: floatBaseValue(binding), tracks: [] };
  }

  return {
    baseValue: floatBaseValue(binding),
    tracks: [{ operation: "OFFSET", keyframes }],
  };
}

function fromKeyframeBinding(
  binding: KeyframeBinding | undefined,
): MotionPropertyBinding {
  if (!binding) {
    return { baseValue: 0, tracks: [] };
  }

  return {
    baseValue: floatBaseValue(binding),
    tracks: binding.tracks.map((track) => ({
      operation: track.keyframeOperation,
      keyframes: readFloatKeyframes(track.keyframes),
    })),
  };
}

function fromTranslationXYBinding(
  manualBinding: ManualKeyframeBinding | undefined,
  animationBinding: KeyframeBinding | undefined,
): { translationX: MotionPropertyBinding; translationY: MotionPropertyBinding } {
  if (animationBinding) {
    const base = vectorBaseValue(animationBinding);
    const tracks = animationBinding.tracks.map((track) => ({
      operation: track.keyframeOperation,
      keyframes: readVectorKeyframes(track.keyframes),
    }));

    return {
      translationX: {
        baseValue: base.x,
        tracks: tracks.map((track) => ({
          operation: track.operation,
          keyframes: track.keyframes.x,
        })),
      },
      translationY: {
        baseValue: base.y,
        tracks: tracks.map((track) => ({
          operation: track.operation,
          keyframes: track.keyframes.y,
        })),
      },
    };
  }

  if (manualBinding) {
    const base = vectorBaseValue(manualBinding);
    const keyframes = readVectorKeyframes(manualBinding.keyframes);
    const track = [{ operation: "OFFSET" as const, keyframes: keyframes.x }];
    const trackY = [{ operation: "OFFSET" as const, keyframes: keyframes.y }];

    return {
      translationX: { baseValue: base.x, tracks: track },
      translationY: { baseValue: base.y, tracks: trackY },
    };
  }

  return {
    translationX: { baseValue: 0, tracks: [] },
    translationY: { baseValue: 0, tracks: [] },
  };
}

function animationBindingHasKeyframes(
  binding: KeyframeBinding | undefined,
): boolean {
  if (!binding) {
    return false;
  }
  return binding.tracks.some((track) => track.keyframes.length > 0);
}

function emptyTranslationBindings(): {
  translationX: MotionPropertyBinding;
  translationY: MotionPropertyBinding;
} {
  return {
    translationX: { baseValue: 0, tracks: [] },
    translationY: { baseValue: 0, tracks: [] },
  };
}

function bindingHasRawKeyframes(
  binding: ManualKeyframeBinding | undefined,
): boolean {
  return Boolean(binding?.keyframes?.length);
}

function readPlayheadSeconds(): number {
  if (typeof figma === "undefined" || typeof figma.motion === "undefined") {
    return 0;
  }
  return figma.motion.playheadPosition ?? 0;
}

/** Reads Motion tracks for kinematic simulation (manual translation wins; uses composed for gaps). */
export function readKinematicMotionPropertyTracks(
  node: SceneNode,
): MotionPropertyTracks | null {
  if (!isMotionCapableNode(node)) {
    return null;
  }

  const manual = readManualOnlyMotionPropertyTracks(node);
  const composed = readComposedAnimationTracks(node);

  if (!manual && !composed) {
    return null;
  }
  if (!composed) {
    return manual;
  }
  if (!manual) {
    return composed;
  }

  return {
    ...manual,
    translationX: motionPropertyBindingHasKeyframes(manual.translationX)
      ? manual.translationX
      : composed.translationX,
    translationY: motionPropertyBindingHasKeyframes(manual.translationY)
      ? manual.translationY
      : composed.translationY,
    rotation: motionPropertyBindingHasKeyframes(manual.rotation)
      ? manual.rotation
      : composed.rotation,
    source: motionPropertyBindingHasKeyframes(manual.translationX) ||
      motionPropertyBindingHasKeyframes(manual.translationY)
      ? "manual"
      : composed.source,
  };
}

function readComposedAnimationTracks(
  node: MotionCapableNode,
): MotionPropertyTracks | null {
  const hasAnimationKeyframes =
    animationBindingHasKeyframes(node.animations.ROTATION) ||
    animationBindingHasKeyframes(node.animations.TRANSLATION_XY) ||
    animationBindingHasKeyframes(node.animations.TRANSLATION_X) ||
    animationBindingHasKeyframes(node.animations.TRANSLATION_Y);

  if (!hasAnimationKeyframes) {
    return null;
  }

  const tracks = emptyMotionPropertyTracks("animations");

  tracks.rotation = animationBindingHasKeyframes(node.animations.ROTATION)
    ? fromKeyframeBinding(node.animations.ROTATION)
    : { baseValue: 0, tracks: [] };

  if (animationBindingHasKeyframes(node.animations.TRANSLATION_XY)) {
    const composed = fromTranslationXYBinding(
      undefined,
      node.animations.TRANSLATION_XY,
    );
    tracks.translationX = composed.translationX;
    tracks.translationY = composed.translationY;
  } else {
    tracks.translationX = animationBindingHasKeyframes(node.animations.TRANSLATION_X)
      ? fromKeyframeBinding(node.animations.TRANSLATION_X)
      : { baseValue: 0, tracks: [] };
    tracks.translationY = animationBindingHasKeyframes(node.animations.TRANSLATION_Y)
      ? fromKeyframeBinding(node.animations.TRANSLATION_Y)
      : { baseValue: 0, tracks: [] };
  }

  const hasAnyTrack =
    motionPropertyBindingHasKeyframes(tracks.translationX) ||
    motionPropertyBindingHasKeyframes(tracks.translationY) ||
    motionPropertyBindingHasKeyframes(tracks.rotation);

  if (!hasAnyTrack) {
    return null;
  }

  return tracks;
}

function manualTranslationHasKeyframes(node: MotionCapableNode): boolean {
  if (
    bindingHasRawKeyframes(node.manualKeyframeTracks.TRANSLATION_XY) ||
    bindingHasRawKeyframes(node.manualKeyframeTracks.TRANSLATION_X) ||
    bindingHasRawKeyframes(node.manualKeyframeTracks.TRANSLATION_Y)
  ) {
    return true;
  }

  const manualXY = fromTranslationXYBinding(
    node.manualKeyframeTracks.TRANSLATION_XY,
    undefined,
  );
  if (
    motionPropertyBindingHasKeyframes(manualXY.translationX) ||
    motionPropertyBindingHasKeyframes(manualXY.translationY)
  ) {
    return true;
  }

  return (
    motionPropertyBindingHasKeyframes(
      fromManualBinding(node.manualKeyframeTracks.TRANSLATION_X),
    ) ||
    motionPropertyBindingHasKeyframes(
      fromManualBinding(node.manualKeyframeTracks.TRANSLATION_Y),
    )
  );
}

function readFloatPropertyBindingPreferManual(
  node: MotionCapableNode,
  field: "TRANSLATION_X" | "TRANSLATION_Y" | "ROTATION",
): MotionPropertyBinding {
  const fromManual = fromManualBinding(node.manualKeyframeTracks[field]);
  if (motionPropertyBindingHasKeyframes(fromManual)) {
    return fromManual;
  }
  if (animationBindingHasKeyframes(node.animations[field])) {
    return fromKeyframeBinding(node.animations[field]);
  }
  return fromManual;
}

function readAnimationsTranslation(
  node: MotionCapableNode,
): { translationX: MotionPropertyBinding; translationY: MotionPropertyBinding } {
  if (animationBindingHasKeyframes(node.animations.TRANSLATION_XY)) {
    return fromTranslationXYBinding(undefined, node.animations.TRANSLATION_XY);
  }

  return {
    translationX: animationBindingHasKeyframes(node.animations.TRANSLATION_X)
      ? fromKeyframeBinding(node.animations.TRANSLATION_X)
      : { baseValue: 0, tracks: [] },
    translationY: animationBindingHasKeyframes(node.animations.TRANSLATION_Y)
      ? fromKeyframeBinding(node.animations.TRANSLATION_Y)
      : { baseValue: 0, tracks: [] },
  };
}

function readTranslationTracks(
  node: MotionCapableNode,
): { translationX: MotionPropertyBinding; translationY: MotionPropertyBinding } {
  if (manualTranslationHasKeyframes(node)) {
    const manualXY = fromTranslationXYBinding(
      node.manualKeyframeTracks.TRANSLATION_XY,
      undefined,
    );
    if (
      motionPropertyBindingHasKeyframes(manualXY.translationX) ||
      motionPropertyBindingHasKeyframes(manualXY.translationY)
    ) {
      return manualXY;
    }

    return {
      translationX: readFloatPropertyBindingPreferManual(node, "TRANSLATION_X"),
      translationY: readFloatPropertyBindingPreferManual(node, "TRANSLATION_Y"),
    };
  }

  const animationsTranslation = readAnimationsTranslation(node);
  if (
    motionPropertyBindingHasKeyframes(animationsTranslation.translationX) ||
    motionPropertyBindingHasKeyframes(animationsTranslation.translationY)
  ) {
    return animationsTranslation;
  }

  return emptyTranslationBindings();
}

function readRotationTrack(node: MotionCapableNode): MotionPropertyBinding {
  return readFloatPropertyBindingPreferManual(node, "ROTATION");
}

function resolveTrackSource(node: MotionCapableNode): MotionPropertyTracks["source"] {
  const animationFields = [
    node.animations.TRANSLATION_X,
    node.animations.TRANSLATION_Y,
    node.animations.TRANSLATION_XY,
    node.animations.ROTATION,
  ];

  return animationFields.some(animationBindingHasKeyframes) ? "animations" : "manual";
}

function readManualOnlyMotionPropertyTracks(
  node: MotionCapableNode,
): MotionPropertyTracks | null {
  const tracks = emptyMotionPropertyTracks("manual");

  const manualXY = fromTranslationXYBinding(
    node.manualKeyframeTracks.TRANSLATION_XY,
    undefined,
  );
  if (
    motionPropertyBindingHasKeyframes(manualXY.translationX) ||
    motionPropertyBindingHasKeyframes(manualXY.translationY)
  ) {
    tracks.translationX = manualXY.translationX;
    tracks.translationY = manualXY.translationY;
  } else {
    tracks.translationX = fromManualBinding(
      node.manualKeyframeTracks.TRANSLATION_X,
    );
    tracks.translationY = fromManualBinding(
      node.manualKeyframeTracks.TRANSLATION_Y,
    );
  }

  tracks.rotation = fromManualBinding(node.manualKeyframeTracks.ROTATION);

  const hasAnyTrack =
    motionPropertyBindingHasKeyframes(tracks.translationX) ||
    motionPropertyBindingHasKeyframes(tracks.translationY) ||
    motionPropertyBindingHasKeyframes(tracks.rotation);

  if (!hasAnyTrack) {
    return null;
  }

  return tracks;
}

export function readMotionPropertyTracks(node: SceneNode): MotionPropertyTracks | null {
  if (!isMotionCapableNode(node)) {
    return null;
  }

  const tracks = emptyMotionPropertyTracks("manual");
  const translation = readTranslationTracks(node);
  tracks.translationX = translation.translationX;
  tracks.translationY = translation.translationY;
  tracks.rotation = readRotationTrack(node);

  tracks.source = resolveTrackSource(node);

  const hasAnyTrack =
    motionPropertyBindingHasKeyframes(tracks.translationX) ||
    motionPropertyBindingHasKeyframes(tracks.translationY) ||
    motionPropertyBindingHasKeyframes(tracks.rotation);

  if (!hasAnyTrack) {
    return null;
  }

  return tracks;
}

export function readKinematicPoseSamplesFromNode(
  node: SceneNode,
  geometry: CenterPoseGeometry,
  durationSeconds: number,
  fps: number,
): KinematicPoseSample[] | null {
  const tracks = readKinematicMotionPropertyTracks(node);
  if (!tracks) {
    return null;
  }

  const designGeometry = designTimeCenterPoseGeometry(
    geometry,
    tracks,
    readPlayheadSeconds(),
  );
  const resolvedTracks = resolveKinematicMotionTracks(designGeometry, tracks);
  return buildKinematicPoseSamples(
    designGeometry,
    resolvedTracks,
    durationSeconds,
    fps,
  );
}

export function nodeHasMotionTracks(node: SceneNode): boolean {
  return readKinematicMotionPropertyTracks(node) !== null;
}

/** @deprecated Use {@link readMotionPropertyTracks}. */
export function readMotionDeltaTracks(node: SceneNode) {
  const tracks = readMotionPropertyTracks(node);
  if (!tracks) {
    return null;
  }

  return {
    translationX: tracks.translationX.tracks.reduce<MotionDeltaKeyframe[]>(
      (acc, track) => acc.concat(track.keyframes),
      [],
    ),
    translationY: tracks.translationY.tracks.reduce<MotionDeltaKeyframe[]>(
      (acc, track) => acc.concat(track.keyframes),
      [],
    ),
    rotation: tracks.rotation.tracks.reduce<MotionDeltaKeyframe[]>(
      (acc, track) => acc.concat(track.keyframes),
      [],
    ),
  };
}
