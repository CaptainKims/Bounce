import type { BodyDefinition } from "./body-definition";
import type { SceneBody } from "./simulation-scene";

/** Maps a scene body to the engine adapter definition. */
export function sceneBodyToDefinition(body: SceneBody): BodyDefinition {
  const isKinematic = body.role === "kinematic";

  return {
    bodyId: body.bodyId,
    figmaNodeId: body.figmaNodeId,
    role: body.role,
    shape: body.shape,
    centerX: body.centerX,
    centerY: body.centerY,
    width: body.width,
    height: body.height,
    rotationDegrees: body.rotationDegrees,
    corners: isKinematic ? undefined : body.corners,
    fixtures: body.fixtures,
    mass: body.mass,
    friction: body.friction,
    restitution: body.restitution,
    initialAngularVelocity: body.initialAngularVelocity,
  };
}
