import type { ChildObjectInfo } from "../../shared/types/selection";
import { DEFAULT_BODY_MATERIAL } from "../../physics/model/defaults";
import { postToPlugin } from "../plugin-bridge";
import { NumberField } from "../components/NumberField";

interface BodyInspectorPanelProps {
  child?: ChildObjectInfo;
}

export function BodyInspectorPanel({ child }: BodyInspectorPanelProps) {
  if (!child) {
    return (
      <section className="panel">
        <h2 className="panel-title">Body Inspector</h2>
        <div className="panel-placeholder">
          Select an object to inspect its physics properties.
        </div>
      </section>
    );
  }

  if (!child.supported) {
    return (
      <section className="panel">
        <h2 className="panel-title">Body Inspector</h2>
        <div className="panel-placeholder">
          {child.unsupportedReason ?? "This object type is not supported."}
        </div>
      </section>
    );
  }

  if (child.assignment === "none" || !child.body) {
    return (
      <section className="panel">
        <h2 className="panel-title">Body Inspector</h2>
        <div className="panel-placeholder">
          Assign {child.name} as Dynamic, Static, or Animated to edit physics
          properties.
        </div>
      </section>
    );
  }

  const body = child.body;
  const figmaNodeId = child.id;

  function updateBody(patch: {
    mass?: number;
    friction?: number;
    restitution?: number;
  }): void {
    postToPlugin({
      type: "UPDATE_BODY",
      payload: {
        figmaNodeId,
        ...patch,
      },
    });
  }

  return (
    <section className="panel">
      <h2 className="panel-title">Body Inspector</h2>
      <div className="inspector-header">
        <strong>{child.name}</strong>
        <span className="badge badge-role">{body.role}</span>
        <span className="inspector-meta">{body.shape}</span>
      </div>
      <div className="field-grid">
        {body.role === "dynamic" && (
          <NumberField
            label="Mass"
            value={body.mass}
            defaultValue={DEFAULT_BODY_MATERIAL.mass}
            onChange={(value) => updateBody({ mass: value })}
          />
        )}
        <NumberField
          label="Friction"
          value={body.friction}
          defaultValue={DEFAULT_BODY_MATERIAL.friction}
          onChange={(value) => updateBody({ friction: value })}
        />
        <NumberField
          label="Restitution"
          value={body.restitution}
          defaultValue={DEFAULT_BODY_MATERIAL.restitution}
          onChange={(value) => updateBody({ restitution: value })}
        />
      </div>
    </section>
  );
}
