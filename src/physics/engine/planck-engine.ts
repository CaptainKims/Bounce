import { Box, Polygon, World, type Body } from "planck";
import {
  figmaGravityToPlanck,
  figmaAngularVelocityToPlanck,
  figmaLocalOffsetToPlanck,
  figmaPositionToPlanck,
  figmaRotationDegreesToPlanckRadians,
  planckAngularVelocityToFigma,
  planckLinearVelocityToFigma,
  planckPositionToFigma,
} from "../coordinates/planck-transform";
import {
  degreesToRadians,
  matterAngleToContinuousFigmaDegrees,
} from "../coordinates/coordinate-converter";
import type { BodyDefinition } from "../simulation/body-definition";
import {
  MAX_CONVEX_FIXTURE_VERTICES,
  MAX_FIXTURES_PER_BODY,
} from "../geometry/convex-fixture";
import { uniformFixtureDensity } from "../geometry/polygon-geometry";
import { getMaxStepMs } from "./collision-config";
import {
  PLANCK_POSITION_ITERATIONS,
  PLANCK_VELOCITY_ITERATIONS,
  planckCircleFixtureShape,
  planckWorldOptions,
} from "./planck-collision-policy";
import type {
  BodyState,
  PhysicsEngine,
  PhysicsWorldConfig,
  PhysicsWorldHandle,
} from "./physics-engine";

export {
  PLANCK_DYNAMIC_CIRCLE_VERTEX_COUNT,
  PLANCK_POSITION_ITERATIONS,
  PLANCK_VELOCITY_ITERATIONS,
} from "./planck-collision-policy";

interface PlanckBodyMeta {
  body: Body;
  figmaRotationDegrees: number;
  planckAngleAtCreation: number;
  isKinematic: boolean;
}

interface PlanckWorldEntry {
  world: World;
  bodyMap: Map<string, PlanckBodyMeta>;
}

let nextWorldId = 0;

function createHandle(): PhysicsWorldHandle {
  nextWorldId += 1;
  return { id: `world-${nextWorldId}` };
}

function fixtureDensity(definition: BodyDefinition): number {
  if (definition.shape === "circle") {
    const radius = Math.min(definition.width, definition.height) / 2;
    const area = Math.PI * radius * radius;
    return definition.mass / area;
  }

  if (definition.shape === "polygon" && definition.fixtures?.length) {
    return uniformFixtureDensity(definition.mass, definition.fixtures);
  }

  return definition.mass / (definition.width * definition.height);
}

function assertValidPolygonFixtures(definition: BodyDefinition): void {
  const fixtures = definition.fixtures;
  if (!fixtures?.length) {
    throw new Error(
      `Polygon body "${definition.bodyId}" requires at least one convex fixture.`,
    );
  }

  if (fixtures.length > MAX_FIXTURES_PER_BODY) {
    throw new Error(
      `Polygon body "${definition.bodyId}" exceeds the ${MAX_FIXTURES_PER_BODY}-fixture limit.`,
    );
  }

  for (const [index, fixture] of fixtures.entries()) {
    if (fixture.localVertices.length < 3) {
      throw new Error(
        `Polygon body "${definition.bodyId}" fixture ${index} needs at least 3 vertices.`,
      );
    }
    if (fixture.localVertices.length > MAX_CONVEX_FIXTURE_VERTICES) {
      throw new Error(
        `Polygon body "${definition.bodyId}" fixture ${index} exceeds the ${MAX_CONVEX_FIXTURE_VERTICES}-vertex limit.`,
      );
    }
  }
}

function createCompoundPolygonFixtures(
  body: Body,
  definition: BodyDefinition,
  material: { friction: number; restitution: number },
  isNonDynamic: boolean,
): void {
  assertValidPolygonFixtures(definition);
  const density = isNonDynamic ? undefined : fixtureDensity(definition);

  for (const fixture of definition.fixtures!) {
    const localVertices = fixture.localVertices.map((vertex) =>
      figmaLocalOffsetToPlanck(vertex),
    );
    body.createFixture({
      shape: Polygon(localVertices),
      ...material,
      ...(density !== undefined ? { density } : {}),
    });
  }
}

function rectangleFixtureShape(
  definition: BodyDefinition,
  useCornerPolygon: boolean,
) {
  if (
    useCornerPolygon &&
    definition.corners &&
    definition.corners.length >= 3
  ) {
    const localVertices = definition.corners.map((corner) =>
      figmaLocalOffsetToPlanck({
        x: corner.x - definition.centerX,
        y: corner.y - definition.centerY,
      }),
    );
    return Polygon(localVertices);
  }

  return Box(definition.width / 2, definition.height / 2);
}

function createPlanckBody(world: World, definition: BodyDefinition): Body {
  const position = figmaPositionToPlanck({
    x: definition.centerX,
    y: definition.centerY,
  });
  const isKinematic = definition.role === "kinematic";
  const isStatic = definition.role === "static";
  const isNonDynamic = isStatic || isKinematic;
  const usesCornerPolygon =
    !isKinematic &&
    definition.shape === "rectangle" &&
    definition.corners !== undefined &&
    definition.corners.length >= 3;
  const angle = usesCornerPolygon
    ? 0
    : figmaRotationDegreesToPlanckRadians(definition.rotationDegrees);

  const bodyType = isKinematic ? "kinematic" : isStatic ? "static" : "dynamic";

  const body = world.createBody({
    type: bodyType,
    position,
    angle,
  });

  const material = {
    friction: definition.friction,
    restitution: definition.restitution,
  };

  if (definition.shape === "circle") {
    const radius = Math.min(definition.width, definition.height) / 2;
    body.createFixture({
      shape: planckCircleFixtureShape(radius, isNonDynamic),
      ...material,
      ...(isNonDynamic ? {} : { density: fixtureDensity(definition) }),
    });
  } else if (definition.shape === "polygon") {
    createCompoundPolygonFixtures(body, definition, material, isNonDynamic);
  } else {
    body.createFixture({
      shape: rectangleFixtureShape(definition, usesCornerPolygon),
      ...material,
      ...(isNonDynamic ? {} : { density: fixtureDensity(definition) }),
    });
  }

  if (
    !isNonDynamic &&
    definition.initialAngularVelocity !== undefined
  ) {
    body.setAngularVelocity(
      figmaAngularVelocityToPlanck(definition.initialAngularVelocity),
    );
  }

  return body;
}

/** Test/debug helper — builds a Planck body in a throwaway world. */
export function createPlanckBodyFromDefinition(
  definition: BodyDefinition,
): { world: World; body: Body } {
  const world = World({
    gravity: { x: 0, y: 0 },
  });
  const body = createPlanckBody(world, definition);
  return { world, body };
}

export function createPlanckPhysicsEngine(): PhysicsEngine {
  const worlds = new Map<string, PlanckWorldEntry>();

  return {
    kind: "planck" as const,

    createWorld(config: PhysicsWorldConfig): PhysicsWorldHandle {
      const handle = createHandle();
      const gravity = figmaGravityToPlanck(config.gravityX, config.gravityY);
      const world = World(planckWorldOptions(gravity));
      worlds.set(handle.id, {
        world,
        bodyMap: new Map(),
      });
      return handle;
    },

    addBody(worldHandle: PhysicsWorldHandle, definition: BodyDefinition): void {
      const entry = worlds.get(worldHandle.id);
      if (!entry) {
        throw new Error(`Unknown physics world: ${worldHandle.id}`);
      }

      const body = createPlanckBody(entry.world, definition);
      entry.bodyMap.set(definition.bodyId, {
        body,
        figmaRotationDegrees: definition.rotationDegrees,
        planckAngleAtCreation: body.getAngle(),
        isKinematic: definition.role === "kinematic",
      });
    },

    setBodyTransform(
      worldHandle: PhysicsWorldHandle,
      bodyId: string,
      transform: { x: number; y: number; rotation: number },
    ): void {
      const entry = worlds.get(worldHandle.id);
      if (!entry) {
        throw new Error(`Unknown physics world: ${worldHandle.id}`);
      }

      const meta = entry.bodyMap.get(bodyId);
      if (!meta) {
        throw new Error(`Unknown body: ${bodyId}`);
      }

      meta.figmaRotationDegrees = transform.rotation;
      meta.body.setTransform(
        figmaPositionToPlanck({ x: transform.x, y: transform.y }),
        figmaRotationDegreesToPlanckRadians(transform.rotation),
      );
      if (meta.isKinematic) {
        meta.body.setLinearVelocity({ x: 0, y: 0 });
        meta.body.setAngularVelocity(0);
      }
    },

    step(worldHandle: PhysicsWorldHandle, deltaMs: number): void {
      const entry = worlds.get(worldHandle.id);
      if (!entry) {
        throw new Error(`Unknown physics world: ${worldHandle.id}`);
      }

      entry.world.step(
        deltaMs / 1000,
        PLANCK_VELOCITY_ITERATIONS,
        PLANCK_POSITION_ITERATIONS,
      );
    },

    getBodyStates(worldHandle: PhysicsWorldHandle): BodyState[] {
      const entry = worlds.get(worldHandle.id);
      if (!entry) {
        throw new Error(`Unknown physics world: ${worldHandle.id}`);
      }

      return [...entry.bodyMap.entries()].map(([bodyId, meta]) => {
        const { body, figmaRotationDegrees, planckAngleAtCreation, isKinematic } =
          meta;
        const position = body.getPosition();
        const figmaPosition = planckPositionToFigma({
          x: position.x,
          y: position.y,
        });
        const figmaRotation = isKinematic
          ? figmaRotationDegrees
          : figmaRotationDegrees +
            matterAngleToContinuousFigmaDegrees(
              body.getAngle() - planckAngleAtCreation,
            );
        const velocity = body.getLinearVelocity();
        const figmaVelocity = planckLinearVelocityToFigma(
          velocity.x,
          velocity.y,
        );

        return {
          bodyId,
          transform: {
            x: figmaPosition.x,
            y: figmaPosition.y,
            rotation: figmaRotation,
          },
          velocityX: figmaVelocity.x,
          velocityY: figmaVelocity.y,
          angularVelocity: planckAngularVelocityToFigma(
            body.getAngularVelocity(),
          ),
          angleRadians: degreesToRadians(figmaRotation),
        };
      });
    },

    destroy(worldHandle: PhysicsWorldHandle): void {
      worlds.delete(worldHandle.id);
    },

    getIntegrationStepMs(config: PhysicsWorldConfig): number {
      return getMaxStepMs(config.gravityX, config.gravityY);
    },
  };
}
