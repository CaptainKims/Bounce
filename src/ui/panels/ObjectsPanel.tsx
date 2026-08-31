import type { SelectionState } from "../../shared/types/selection";
import { ChildObjectRow } from "../components/ChildObjectRow";
import { EmptyState } from "../components/EmptyState";

interface ObjectsPanelProps {
  state: SelectionState;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

export function ObjectsPanel({
  state,
  selectedNodeId,
  onSelectNode,
}: ObjectsPanelProps) {
  return (
    <section className="panel">
      <h2 className="panel-title">Scene Objects</h2>

      {state.kind === "none" && (
        <EmptyState
          title="No frame selected"
          message="Select a top-level frame to inspect its direct children."
        />
      )}

      {state.kind === "invalid" && state.reason === "multiple" && (
        <EmptyState
          title="Multiple selection"
          message={`${state.selectionCount} items selected. Select exactly one frame.`}
        />
      )}

      {state.kind === "invalid" && state.reason === "not-frame" && (
        <EmptyState
          title="Selection is not a frame"
          message="Select a frame to use as the physics scene."
        />
      )}

      {state.kind === "valid" && (
        <>
          {state.configWarning && (
            <div className="banner banner-warning">{state.configWarning}</div>
          )}

          {!state.frame.isTopLevel && (
            <div className="banner banner-warning">
              This frame is nested. Motion timelines work best on top-level
              frames placed directly on the page.
            </div>
          )}

          <div className="frame-summary">
            <div className="frame-stat">
              <span className="frame-stat-label">Frame</span>
              <span className="frame-stat-value">{state.frame.name}</span>
            </div>
            <div className="frame-stat">
              <span className="frame-stat-label">Size</span>
              <span className="frame-stat-value">
                {Math.round(state.frame.width)}×{Math.round(state.frame.height)}
              </span>
            </div>
            <div className="frame-stat">
              <span className="frame-stat-label">Direct children</span>
              <span className="frame-stat-value">{state.frame.childCount}</span>
            </div>
            <div className="frame-stat">
              <span className="frame-stat-label">Physics bodies</span>
              <span className="frame-stat-value">
                {state.children.filter((c) => c.assignment !== "none").length}
              </span>
            </div>
          </div>

          {state.children.length === 0 ? (
            <EmptyState
              title="No direct children"
              message="Add rectangles or ellipses as direct children of this frame."
            />
          ) : (
            <ul className="object-list">
              {state.children.map((child) => (
                <ChildObjectRow
                  key={child.id}
                  child={child}
                  selected={child.id === selectedNodeId}
                  onSelect={() => onSelectNode(child.id)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
