/**
 * Domain joint definitions — persisted and passed to the engine adapter.
 * Not wired to simulation yet (Phase 7).
 */

export interface RevoluteJointDefinition {
  id: string;
  bodyAId: string;
  bodyBId: string;
  /** Anchor in frame-local physics coordinates (pixels). */
  anchorX: number;
  anchorY: number;
  enableLimit?: boolean;
  lowerAngleRadians?: number;
  upperAngleRadians?: number;
}

export interface DistanceJointDefinition {
  id: string;
  bodyAId: string;
  bodyBId: string;
  anchorAX: number;
  anchorAY: number;
  anchorBX: number;
  anchorBY: number;
  length: number;
}

export type PhysicsJointDefinition =
  | RevoluteJointDefinition
  | DistanceJointDefinition;
