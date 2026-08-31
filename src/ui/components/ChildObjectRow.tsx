import type { ChildObjectInfo } from "../../shared/types/selection";
import type { BodyAssignment } from "../../shared/types/physics-config-view";
import { postToPlugin } from "../plugin-bridge";
import { RoleSelect } from "./RoleSelect";

interface ChildObjectRowProps {
  child: ChildObjectInfo;
  selected: boolean;
  onSelect: () => void;
}

export function ChildObjectRow({ child, selected, onSelect }: ChildObjectRowProps) {
  function handleAssignmentChange(assignment: BodyAssignment): void {
    postToPlugin({
      type: "SET_BODY_ASSIGNMENT",
      payload: {
        figmaNodeId: child.id,
        figmaType: child.figmaType,
        assignment,
      },
    });
  }

  return (
    <li className={`object-row ${selected ? "object-row-selected" : ""}`}>
      <button
        type="button"
        className="object-row-button"
        onClick={onSelect}
      >
        <div className="object-row-main">
          <div className="object-name">{child.name}</div>
          <div className="object-meta">
            {child.figmaType} · {Math.round(child.width)}×{Math.round(child.height)}
            {!child.supported && child.unsupportedReason
              ? ` · ${child.unsupportedReason}`
              : null}
          </div>
        </div>
      </button>

      <div className="object-row-controls">
        {child.supported ? (
          <RoleSelect
            value={child.assignment}
            onChange={handleAssignmentChange}
          />
        ) : (
          <span className="badge badge-unsupported">Unsupported</span>
        )}
      </div>
    </li>
  );
}
