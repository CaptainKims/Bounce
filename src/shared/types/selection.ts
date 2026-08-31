import type { BodyAssignment, BodyConfigView, PhysicsConfigView } from "./physics-config-view";

export type { WorldConfigView } from "./physics-config-view";

export interface FrameInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  /** True when the frame's parent is a PAGE (top-level frame). */
  isTopLevel: boolean;
  childCount: number;
}

export interface ChildObjectInfo {
  id: string;
  name: string;
  figmaType: string;
  supported: boolean;
  unsupportedReason?: string;
  width: number;
  height: number;
  assignment: BodyAssignment;
  body?: BodyConfigView;
}

export type { BodyAssignment, BodyConfigView, PhysicsConfigView };

export type SelectionState =
  | { kind: "none" }
  | {
      kind: "invalid";
      reason: "multiple" | "not-frame";
      selectionCount: number;
    }
  | {
      kind: "valid";
      frame: FrameInfo;
      children: ChildObjectInfo[];
      config: PhysicsConfigView;
      configWarning?: string;
    };
