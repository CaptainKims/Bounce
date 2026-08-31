import type { BakeSummaryView } from "../types/bake-view";
import type { ResetSummaryView } from "../types/reset-view";
import type { SelectionState } from "../types/selection";

/** Messages sent from the main thread to the plugin UI. */
export type MainToUiMessage =
  | { type: "SCENE_STATE"; payload: SelectionState }
  | { type: "BAKE_RESULT"; payload: BakeSummaryView }
  | { type: "RESET_RESULT"; payload: ResetSummaryView }
  | { type: "ERROR"; payload: { code: string; message: string } };
