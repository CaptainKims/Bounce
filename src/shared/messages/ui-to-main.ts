import type { BodyAssignment } from "../types/physics-config-view";
import type { WorldConfigView } from "../types/physics-config-view";

/** Messages sent from the plugin UI to the main thread. */
export type UiToMainMessage =
  | { type: "INIT" }
  | { type: "REQUEST_SELECTION" }
  | { type: "UPDATE_WORLD_SETTINGS"; payload: WorldConfigView }
  | {
      type: "SET_BODY_ASSIGNMENT";
      payload: { figmaNodeId: string; figmaType: string; assignment: BodyAssignment };
    }
  | {
      type: "UPDATE_BODY";
      payload: {
        figmaNodeId: string;
        mass?: number;
        friction?: number;
        restitution?: number;
      };
    }
  | { type: "BAKE_TO_MOTION" }
  | { type: "RESET_SCENE" };
