export type {
  BodyState,
  PhysicsEngine,
  PhysicsEngineKind,
  PhysicsWorldConfig,
  PhysicsWorldHandle,
} from "./physics-engine";

export {
  createPhysicsEngine,
  DEFAULT_PHYSICS_ENGINE_KIND,
  getActivePhysicsEngineKind,
  setActivePhysicsEngineKind,
} from "./physics-engine-factory";

export type {
  DistanceJointDefinition,
  PhysicsJointDefinition,
  RevoluteJointDefinition,
} from "./physics-joint";

export {
  createPlanckBodyFromDefinition,
  createPlanckPhysicsEngine,
  PLANCK_DYNAMIC_CIRCLE_VERTEX_COUNT,
  PLANCK_POSITION_ITERATIONS,
  PLANCK_VELOCITY_ITERATIONS,
} from "./planck-engine";

export {
  configurePlanckGlobalSettings,
  planckCircleFixtureShape,
  planckWorldOptions,
} from "./planck-collision-policy";

export { getMaxStepMs } from "./collision-config";
