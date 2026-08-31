import type { ResetSummaryView } from "../../shared/types/reset-view";
import { postToPlugin } from "../plugin-bridge";

interface ResetPanelProps {
  disabled: boolean;
  resetting: boolean;
  summary: ResetSummaryView | null;
  onReset: () => void;
}

export function ResetPanel({
  disabled,
  resetting,
  summary,
  onReset,
}: ResetPanelProps) {
  return (
    <section className="panel">
      <h2 className="panel-title">Reset Scene</h2>

      <p className="bake-hint">
        Removes plugin-baked Motion tracks only (your manual keyframes are kept),
        restores saved layout and timeline duration, clears plugin data and debug
        overlays, and resets body assignments.
      </p>

      <button
        type="button"
        className="danger-button"
        disabled={disabled || resetting}
        onClick={onReset}
      >
        {resetting ? "Resetting…" : "Reset Everything"}
      </button>

      {summary && (
        <div className="banner banner-success">
          Reset complete. Removed {summary.removedTrackCount} Motion track
          {summary.removedTrackCount === 1 ? "" : "s"}
          {summary.restoredNodeCount > 0
            ? `, restored ${summary.restoredNodeCount} object layout`
            : ""}
          {summary.timelineRestored ? ", restored timeline duration" : ""}
          {summary.clearedPluginKeys.length > 0
            ? `, cleared ${summary.clearedPluginKeys.length} plugin data key${summary.clearedPluginKeys.length === 1 ? "" : "s"}`
            : ""}
          . Re-assign bodies to start fresh.
        </div>
      )}
    </section>
  );
}

export function resetSceneFromUi(): void {
  postToPlugin({ type: "RESET_SCENE" });
}
