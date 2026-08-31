import { useEffect, useState } from "react";
import type { WorldConfigView } from "../../shared/types/physics-config-view";
import { DEFAULT_WORLD } from "../../physics/model/defaults";
import { postToPlugin } from "../plugin-bridge";
import { NumberField } from "../components/NumberField";

interface WorldSettingsPanelProps {
  world: WorldConfigView | null;
  disabled: boolean;
}

export function WorldSettingsPanel({ world, disabled }: WorldSettingsPanelProps) {
  const [draft, setDraft] = useState<WorldConfigView | null>(world);

  useEffect(() => {
    setDraft(world);
  }, [world]);

  if (!draft) {
    return (
      <section className="panel">
        <h2 className="panel-title">World Settings</h2>
        <div className="panel-placeholder">
          Select a frame to configure gravity, duration, and FPS.
        </div>
      </section>
    );
  }

  const currentDraft = draft;

  function commit(next: WorldConfigView): void {
    setDraft(next);
    postToPlugin({ type: "UPDATE_WORLD_SETTINGS", payload: next });
  }

  function updateField<K extends keyof WorldConfigView>(
    key: K,
    value: WorldConfigView[K],
  ): void {
    commit({
      ...currentDraft,
      [key]: value,
    });
  }

  return (
    <section className="panel">
      <h2 className="panel-title">World Settings</h2>
      <div className="field-grid">
        <NumberField
          label="Gravity X"
          value={currentDraft.gravityX}
          defaultValue={DEFAULT_WORLD.gravity.x}
          disabled={disabled}
          onChange={(value) => updateField("gravityX", value)}
        />
        <NumberField
          label="Gravity Y"
          value={currentDraft.gravityY}
          defaultValue={DEFAULT_WORLD.gravity.y}
          disabled={disabled}
          onChange={(value) => updateField("gravityY", value)}
        />
        <NumberField
          label="Duration (s)"
          value={currentDraft.duration}
          defaultValue={DEFAULT_WORLD.duration}
          disabled={disabled}
          onChange={(value) => updateField("duration", value)}
        />
        <NumberField
          label="FPS"
          value={currentDraft.fps}
          defaultValue={DEFAULT_WORLD.fps}
          disabled={disabled}
          onChange={(value) => updateField("fps", value)}
        />
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={currentDraft.frameBoundsAsWalls}
            disabled={disabled}
            onChange={(event) =>
              updateField("frameBoundsAsWalls", event.target.checked)
            }
          />
          Frame bounds as walls
        </label>
        {currentDraft.frameBoundsAsWalls && (
          <NumberField
            label="Wall thickness (px)"
            value={currentDraft.wallThickness}
            defaultValue={DEFAULT_WORLD.wallThickness ?? 24}
            disabled={disabled}
            onChange={(value) => updateField("wallThickness", value)}
          />
        )}
      </div>
    </section>
  );
}
