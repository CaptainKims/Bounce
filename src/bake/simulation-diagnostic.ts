import type { BodyMotionTracks } from "./keyframe-builder";
import { buildBodyMotionTracks } from "./keyframe-builder";
import type {
  BodySimulationSamples,
  PhysicsSample,
  SimulationResult,
} from "./simulation-result";

export interface SampleRow {
  time: number;
  x: number;
  y: number;
  rotation: number;
  vx?: number;
  vy?: number;
  angularVelocity?: number;
}

export interface BodyDiagnosticReport {
  bodyId: string;
  role?: "static" | "dynamic" | "kinematic";
  simulationFirst: SampleRow[];
  simulationLast: SampleRow[];
  motionBakeFirst: SampleRow[];
  motionBakeLast: SampleRow[];
}

export interface SimulationDiagnosticReport {
  duration: number;
  fps: number;
  sampleIntervalMs: number;
  physicsStepMs: number;
  bodies: BodyDiagnosticReport[];
}

function toSimulationRow(sample: PhysicsSample): SampleRow {
  return {
    time: sample.time,
    x: sample.x,
    y: sample.y,
    rotation: sample.rotation,
    vx: sample.vx,
    vy: sample.vy,
    angularVelocity: sample.angularVelocity,
  };
}

function toMotionRow(
  sample: PhysicsSample,
  tracks: BodyMotionTracks,
  index: number,
): SampleRow {
  return {
    time: sample.time,
    x: tracks.translationX[index]?.value ?? 0,
    y: tracks.translationY[index]?.value ?? 0,
    rotation: tracks.rotation[index]?.value ?? 0,
  };
}

function edgeSamples<T>(samples: T[], count: number): T[] {
  if (samples.length <= count * 2) {
    return samples;
  }
  return [...samples.slice(0, count), ...samples.slice(-count)];
}

export function buildSimulationDiagnosticReport(
  result: SimulationResult,
  dynamicFigmaNodeIds?: ReadonlySet<string>,
): SimulationDiagnosticReport {
  const bodies: BodyDiagnosticReport[] = [];

  for (const body of Object.values(result.bodies)) {
    if (dynamicFigmaNodeIds && !dynamicFigmaNodeIds.has(body.figmaNodeId)) {
      continue;
    }

    const tracks = buildBodyMotionTracks(body);
    const simRows = body.samples.map(toSimulationRow);
    const motionRows = body.samples.map((sample, index) =>
      toMotionRow(sample, tracks, index),
    );

    bodies.push({
      bodyId: body.bodyId,
      role: body.role,
      simulationFirst: edgeSamples(simRows, 3),
      simulationLast: edgeSamples(simRows, 3).slice(-3),
      motionBakeFirst: edgeSamples(motionRows, 3),
      motionBakeLast: edgeSamples(motionRows, 3).slice(-3),
    });
  }

  return {
    duration: result.duration,
    fps: result.fps,
    sampleIntervalMs: result.sampleIntervalMs,
    physicsStepMs: result.physicsStepMs,
    bodies,
  };
}

export function formatSampleTable(
  label: string,
  rows: SampleRow[],
  includeVelocity = true,
): string {
  const header = includeVelocity
    ? `${label}\ntime\tx\ty\trotation\tvx\tvy\tangularVelocity`
    : `${label}\ntime\tx\ty\trotation`;
  const lines = rows.map((row) => {
    if (includeVelocity) {
      return [
        row.time.toFixed(3),
        row.x.toFixed(2),
        row.y.toFixed(2),
        row.rotation.toFixed(2),
        (row.vx ?? 0).toFixed(4),
        (row.vy ?? 0).toFixed(4),
        (row.angularVelocity ?? 0).toFixed(6),
      ].join("\t");
    }
    return [
      row.time.toFixed(3),
      row.x.toFixed(2),
      row.y.toFixed(2),
      row.rotation.toFixed(2),
    ].join("\t");
  });
  return [header, ...lines].join("\n");
}

export function formatDiagnosticReport(
  report: SimulationDiagnosticReport,
): string {
  const sections: string[] = [];
  for (const body of report.bodies) {
    sections.push(
      `=== ${body.bodyId} (${body.role ?? "unknown"}) ===`,
      formatSampleTable("Simulation (first)", body.simulationFirst),
      formatSampleTable("Simulation (last)", body.simulationLast),
      formatSampleTable("Motion bake (first)", body.motionBakeFirst, false),
      formatSampleTable("Motion bake (last)", body.motionBakeLast, false),
    );
  }
  return sections.join("\n\n");
}

/** Detects a ±360° discontinuity in rotation samples (wrap artifact). */
export function hasRotationDiscontinuity(
  samples: Pick<PhysicsSample, "rotation">[],
  thresholdDegrees = 300,
): boolean {
  for (let i = 1; i < samples.length; i += 1) {
    const delta = Math.abs(samples[i].rotation - samples[i - 1].rotation);
    if (delta > thresholdDegrees) {
      return true;
    }
  }
  return false;
}

export function maxAbsAngularVelocity(body: BodySimulationSamples): number {
  return body.samples.reduce(
    (max, sample) => Math.max(max, Math.abs(sample.angularVelocity)),
    0,
  );
}
