import type {
  PhysicsBodyV1,
  PhysicsDocumentV1,
  WorldSettingsV1,
} from "./physics-document";
import type {
  BodyConfigView,
  PhysicsConfigView,
  WorldConfigView,
} from "../../shared/types/physics-config-view";

export function toWorldConfigView(world: WorldSettingsV1): WorldConfigView {
  return {
    gravityX: world.gravity.x,
    gravityY: world.gravity.y,
    duration: world.duration,
    fps: world.fps,
    frameBoundsAsWalls: world.frameBoundsAsWalls ?? false,
    wallThickness: world.wallThickness ?? 24,
  };
}

export function toBodyConfigView(body: PhysicsBodyV1): BodyConfigView {
  return {
    id: body.id,
    role: body.role,
    shape: body.shape,
    mass: body.mass,
    friction: body.friction,
    restitution: body.restitution,
  };
}

export function toPhysicsConfigView(config: PhysicsDocumentV1): PhysicsConfigView {
  return {
    world: toWorldConfigView(config.world),
  };
}

export function worldConfigViewToDomain(view: WorldConfigView): WorldSettingsV1 {
  return {
    gravity: { x: view.gravityX, y: view.gravityY },
    duration: view.duration,
    fps: view.fps,
    frameBoundsAsWalls: view.frameBoundsAsWalls,
    wallThickness: view.wallThickness,
  };
}
