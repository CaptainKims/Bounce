import type { BakeSummaryView } from "../../shared/types/bake-view";
import { postToPlugin } from "../plugin-bridge";

interface BakeControlsPanelProps {
  disabled: boolean;
  baking: boolean;
  summary: BakeSummaryView | null;
  onBake: () => void;
}

export function BakeControlsPanel({
  disabled,
  baking,
  summary,
  onBake,
}: BakeControlsPanelProps) {
  return (
    <section className="panel">
      <h2 className="panel-title">Simulate &amp; Bake</h2>

      <button
        type="button"
        className="primary-button"
        disabled={disabled || baking}
        onClick={onBake}
      >
        {baking ? "Simulating & baking…" : "Simulate & Bake"}
      </button>

      <p className="bake-hint">
        Runs physics from the saved config and writes Motion keyframes for
        dynamic bodies. Uses design-time geometry when the playhead is not at
        0s.
      </p>

      {summary && (
        <div className="simulation-summary">
          <div className="frame-summary">
            <div className="frame-stat">
              <span className="frame-stat-label">Bodies baked</span>
              <span className="frame-stat-value">{summary.bakedBodyCount}</span>
            </div>
            <div className="frame-stat">
              <span className="frame-stat-label">Tracks</span>
              <span className="frame-stat-value">{summary.trackCount}</span>
            </div>
            <div className="frame-stat">
              <span className="frame-stat-label">Duration</span>
              <span className="frame-stat-value">{summary.duration}s</span>
            </div>
            <div className="frame-stat">
              <span className="frame-stat-label">Keyframes</span>
              <span className="frame-stat-value">{summary.stepCount}/track</span>
            </div>
          </div>
          <div className="banner banner-success">
            Motion keyframes written. Open the Motion timeline on this frame to
            preview.
          </div>
        </div>
      )}
    </section>
  );
}

export function bakeToMotionFromUi(): void {
  postToPlugin({ type: "BAKE_TO_MOTION" });
}
