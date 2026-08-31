import type { KinematicPoseSample } from "./simulation-scene";

function interpolatePose(
  from: KinematicPoseSample,
  to: KinematicPoseSample,
  timeSeconds: number,
): KinematicPoseSample {
  const span = to.time - from.time;
  if (span <= 0) {
    return { ...from, time: timeSeconds };
  }

  const alpha = (timeSeconds - from.time) / span;
  return {
    time: timeSeconds,
    centerX: from.centerX + (to.centerX - from.centerX) * alpha,
    centerY: from.centerY + (to.centerY - from.centerY) * alpha,
    rotationDegrees:
      from.rotationDegrees +
      (to.rotationDegrees - from.rotationDegrees) * alpha,
  };
}

/** Sample a pre-built kinematic path with linear interpolation between poses. */
export function sampleKinematicPath(
  path: readonly KinematicPoseSample[],
  timeSeconds: number,
): KinematicPoseSample {
  if (path.length === 0) {
    throw new Error("Kinematic path must contain at least one sample.");
  }

  const sorted = path;
  if (timeSeconds <= sorted[0]!.time) {
    return sorted[0]!;
  }

  const last = sorted[sorted.length - 1]!;
  if (timeSeconds >= last.time) {
    return last;
  }

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const current = sorted[i]!;
    const next = sorted[i + 1]!;
    if (timeSeconds >= current.time && timeSeconds <= next.time) {
      return interpolatePose(current, next, timeSeconds);
    }
  }

  return last;
}
