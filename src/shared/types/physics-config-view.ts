export type BodyRole = "dynamic" | "static" | "kinematic";
export type PhysicsShape = "rectangle" | "circle" | "polygon";
export type BodyAssignment = "none" | BodyRole;

export interface BodyConfigView {
  id: string;
  role: BodyRole;
  shape: PhysicsShape;
  mass: number;
  friction: number;
  restitution: number;
}

export interface WorldConfigView {
  gravityX: number;
  gravityY: number;
  duration: number;
  fps: number;
  frameBoundsAsWalls: boolean;
  wallThickness: number;
}

export interface PhysicsConfigView {
  world: WorldConfigView;
}
