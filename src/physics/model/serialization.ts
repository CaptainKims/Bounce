import type {
  PhysicsBodyV1,
  PhysicsDocumentV1,
  WorldSettingsV1,
} from "./physics-document";
import { createEmptyPhysicsDocument } from "./physics-document";
import { PHYSICS_LIMITS } from "./defaults";

export interface ParseResult {
  ok: true;
  config: PhysicsDocumentV1;
}

export interface ParseError {
  ok: false;
  reason: string;
}

export type PhysicsDocumentParseResult = ParseResult | ParseError;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function parseWorld(value: unknown): WorldSettingsV1 | null {
  if (!isRecord(value)) {
    return null;
  }

  const gravity = value.gravity;
  if (
    !isRecord(gravity) ||
    !isFiniteNumber(gravity.x) ||
    !isFiniteNumber(gravity.y)
  ) {
    return null;
  }

  if (!isFiniteNumber(value.duration) || !isFiniteNumber(value.fps)) {
    return null;
  }

  const frameBoundsAsWalls =
    value.frameBoundsAsWalls === undefined
      ? false
      : value.frameBoundsAsWalls === true;
  const wallThickness =
    value.wallThickness === undefined
      ? 24
      : isFiniteNumber(value.wallThickness)
        ? value.wallThickness
        : null;

  if (wallThickness === null) {
    return null;
  }

  return {
    gravity: { x: gravity.x, y: gravity.y },
    duration: value.duration,
    fps: value.fps,
    frameBoundsAsWalls,
    wallThickness,
  };
}

function parseBody(value: unknown): PhysicsBodyV1 | null {
  if (!isRecord(value)) {
    return null;
  }

  const { id, figmaNodeId, role, shape, mass, friction, restitution } = value;
  const figmaType =
    value.figmaType === undefined
      ? undefined
      : typeof value.figmaType === "string"
        ? value.figmaType
        : null;

  if (
    typeof id !== "string" ||
    typeof figmaNodeId !== "string" ||
    (role !== "dynamic" && role !== "static" && role !== "kinematic") ||
    (shape !== "rectangle" && shape !== "circle" && shape !== "polygon") ||
    !isFiniteNumber(mass) ||
    !isFiniteNumber(friction) ||
    !isFiniteNumber(restitution) ||
    figmaType === null
  ) {
    return null;
  }

  return {
    id,
    figmaNodeId,
    role,
    shape,
    ...(figmaType !== undefined ? { figmaType } : {}),
    mass,
    friction,
    restitution,
  };
}

export function parsePhysicsDocument(raw: string): PhysicsDocumentParseResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "Invalid JSON" };
  }

  if (!isRecord(parsed)) {
    return { ok: false, reason: "Config must be an object" };
  }

  if (parsed.version !== 1) {
    return { ok: false, reason: "Unsupported config version" };
  }

  if (typeof parsed.sceneFrameId !== "string") {
    return { ok: false, reason: "Missing sceneFrameId" };
  }

  const world = parseWorld(parsed.world);
  if (!world) {
    return { ok: false, reason: "Invalid world settings" };
  }

  if (!isRecord(parsed.bodies)) {
    return { ok: false, reason: "Invalid bodies map" };
  }

  if (!Array.isArray(parsed.joints)) {
    return { ok: false, reason: "Invalid joints array" };
  }

  const bodies: Record<string, PhysicsBodyV1> = {};
  for (const [key, bodyValue] of Object.entries(parsed.bodies)) {
    const body = parseBody(bodyValue);
    if (!body) {
      return { ok: false, reason: `Invalid body entry: ${key}` };
    }
    bodies[key] = body;
  }

  return {
    ok: true,
    config: {
      version: 1,
      sceneFrameId: parsed.sceneFrameId,
      world,
      bodies,
      joints: [],
    },
  };
}

export function serializePhysicsDocument(config: PhysicsDocumentV1): string {
  return JSON.stringify(config);
}

export function loadOrCreatePhysicsDocument(
  frame: FrameNode,
  raw: string | null,
): { config: PhysicsDocumentV1; warning?: string } {
  if (!raw) {
    return { config: createEmptyPhysicsDocument(frame.id) };
  }

  const result = parsePhysicsDocument(raw);
  if (!result.ok) {
    return {
      config: createEmptyPhysicsDocument(frame.id),
      warning: `Stored config was invalid (${result.reason}). Starting fresh.`,
    };
  }

  return { config: result.config };
}

export function clampWorld(world: WorldSettingsV1): WorldSettingsV1 {
  return {
    gravity: {
      x: clamp(world.gravity.x, PHYSICS_LIMITS.minGravity, PHYSICS_LIMITS.maxGravity),
      y: clamp(world.gravity.y, PHYSICS_LIMITS.minGravity, PHYSICS_LIMITS.maxGravity),
    },
    duration: clamp(world.duration, PHYSICS_LIMITS.minDuration, PHYSICS_LIMITS.maxDuration),
    fps: clamp(world.fps, PHYSICS_LIMITS.minFps, PHYSICS_LIMITS.maxFps),
    frameBoundsAsWalls: world.frameBoundsAsWalls ?? false,
    wallThickness: clamp(
      world.wallThickness ?? 24,
      PHYSICS_LIMITS.minWallThickness,
      PHYSICS_LIMITS.maxWallThickness,
    ),
  };
}

export function clampBody(body: PhysicsBodyV1): PhysicsBodyV1 {
  const minMass =
    body.role === "dynamic" ? PHYSICS_LIMITS.minMass : 0;

  return {
    ...body,
    mass: clamp(body.mass, minMass, PHYSICS_LIMITS.maxMass),
    friction: clamp(body.friction, PHYSICS_LIMITS.minFriction, PHYSICS_LIMITS.maxFriction),
    restitution: clamp(
      body.restitution,
      PHYSICS_LIMITS.minRestitution,
      PHYSICS_LIMITS.maxRestitution,
    ),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
