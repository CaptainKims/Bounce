import { useEffect, useState } from "react";
import type { MainToUiMessage } from "../shared/messages/main-to-ui";
import type { BakeSummaryView } from "../shared/types/bake-view";
import type { ResetSummaryView } from "../shared/types/reset-view";
import type { SelectionState } from "../shared/types/selection";
import { postToPlugin } from "./plugin-bridge";
import { ObjectsPanel } from "./panels/ObjectsPanel";
import { WorldSettingsPanel } from "./panels/WorldSettingsPanel";
import { BodyInspectorPanel } from "./panels/BodyInspectorPanel";
import { BakeControlsPanel, bakeToMotionFromUi } from "./panels/BakeControlsPanel";
import { ResetPanel, resetSceneFromUi } from "./panels/ResetPanel";

export function App() {
  const [sceneState, setSceneState] = useState<SelectionState>({ kind: "none" });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bakeSummary, setBakeSummary] = useState<BakeSummaryView | null>(null);
  const [baking, setBaking] = useState(false);
  const [resetSummary, setResetSummary] = useState<ResetSummaryView | null>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    function handleMessage(event: MessageEvent): void {
      const message = event.data.pluginMessage as MainToUiMessage | undefined;
      if (!message) {
        return;
      }

      if (message.type === "SCENE_STATE") {
        setSceneState(message.payload);
        setErrorMessage(null);

        if (message.payload.kind !== "valid") {
          setSelectedNodeId(null);
          return;
        }

        setSelectedNodeId((current) =>
          current &&
          message.payload.kind === "valid" &&
          message.payload.children.some((child) => child.id === current)
            ? current
            : null,
        );
      }

      if (message.type === "BAKE_RESULT") {
        setBaking(false);
        setBakeSummary(message.payload);
        setResetSummary(null);
        setErrorMessage(null);
      }

      if (message.type === "RESET_RESULT") {
        setResetting(false);
        setResetSummary(message.payload);
        setBakeSummary(null);
        setErrorMessage(null);
      }

      if (message.type === "ERROR") {
        setBaking(false);
        setResetting(false);
        setErrorMessage(message.payload.message);
      }
    }

    window.addEventListener("message", handleMessage);
    postToPlugin({ type: "INIT" });

    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const selectedChild =
    sceneState.kind === "valid"
      ? sceneState.children.find((child) => child.id === selectedNodeId)
      : undefined;

  const hasDynamicBody =
    sceneState.kind === "valid" &&
    sceneState.children.some((child) => child.assignment === "dynamic");

  function handleBake(): void {
    setBaking(true);
    setBakeSummary(null);
    setResetSummary(null);
    bakeToMotionFromUi();
  }

  function handleReset(): void {
    setResetting(true);
    setResetSummary(null);
    setBakeSummary(null);
    resetSceneFromUi();
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Figma Physics</h1>
        <p>Rigid-body physics for Figma Motion</p>
      </header>

      <main className="app-body">
        {errorMessage && (
          <div className="banner banner-error">{errorMessage}</div>
        )}

        <ObjectsPanel
          state={sceneState}
          selectedNodeId={selectedNodeId}
          onSelectNode={setSelectedNodeId}
        />

        <WorldSettingsPanel
          disabled={sceneState.kind !== "valid"}
          world={sceneState.kind === "valid" ? sceneState.config.world : null}
        />

        <BodyInspectorPanel child={selectedChild} />

        <BakeControlsPanel
          disabled={sceneState.kind !== "valid" || !hasDynamicBody}
          baking={baking}
          summary={bakeSummary}
          onBake={handleBake}
        />

        <ResetPanel
          disabled={sceneState.kind !== "valid"}
          resetting={resetting}
          summary={resetSummary}
          onReset={handleReset}
        />
      </main>
    </div>
  );
}
