/**
 * Versioned physics configuration stored in Figma plugin data.
 * This is the source of truth — not Motion keyframes.
 */
export interface PhysicsDocumentV1 {
  version: 1;
  sceneFrameId: string;
  world: WorldSettingsV1;
  bodies: Record<string, PhysicsBodyV1>;
  joints: JointV1[];
}

export interface WorldSettingsV1 {
  gravity: { x: number; y: number };
  duration: number;
  fps: number;
  /** When true, synthetic static colliders are added at frame edges. */
  frameBoundsAsWalls?: boolean;
  /** Thickness of synthetic frame wall colliders in pixels. */
  wallThickness?: number;
}

export type BodyRoleV1 = "dynamic" | "static" | "kinematic";

export interface PhysicsBodyV1 {
  id: string;
  figmaNodeId: string;
  role: BodyRoleV1;
  shape: "rectangle" | "circle" | "polygon";
  /** Original Figma node type — used to pick a shape adapter at runtime. */
  figmaType?: string;
  mass: number;
  friction: number;
  restitution: number;
}

/** Stub for Phase 7+ hinge/connector joints. */
export interface JointV1 {
  id: string;
  type: "hinge" | "distance";
}

export function createEmptyPhysicsDocument(
  sceneFrameId: string,
): PhysicsDocumentV1 {
  return {
    version: 1,
    sceneFrameId,
    world: {
      gravity: { x: 0, y: 1 },
      duration: 2,
      fps: 60,
      frameBoundsAsWalls: false,
      wallThickness: 24,
    },
    bodies: {},
    joints: [],
  };
}
