import type { UiToMainMessage } from "../shared/messages/ui-to-main";
import type { MainToUiMessage } from "../shared/messages/main-to-ui";
import {
  applyBodyAssignment,
  applyBodyProperties,
  applyWorldSettings,
} from "./handlers/config-handlers";
import { buildSceneState, getSelectedFrame, loadConfigForOperation, loadSyncedConfig, persistConfig } from "./figma/scene-state";
import { savePhysicsConfig } from "./persistence/config-store";
import {
  captureAndSaveLayoutSnapshot,
  loadLayoutSnapshot,
} from "./persistence/layout-snapshot-store";
import { executeBake } from "./bake/bake-service";
import { executeReset } from "./bake/reset-service";
import { clearSimulationCache } from "./simulation/simulation-service";

figma.showUI(__html__, {
  width: 360,
  height: 640,
  themeColors: true,
});

function postToUi(message: MainToUiMessage): void {
  figma.ui.postMessage(message);
}

function sendSceneState(): void {
  postToUi({
    type: "SCENE_STATE",
    payload: buildSceneState(figma.currentPage.selection),
  });
}

function sendError(code: string, message: string): void {
  postToUi({ type: "ERROR", payload: { code, message } });
}

function handleUiMessage(message: UiToMainMessage): void {
  switch (message.type) {
    case "INIT":
    case "REQUEST_SELECTION":
      sendSceneState();
      break;

    case "UPDATE_WORLD_SETTINGS": {
      const frame = getSelectedFrame(figma.currentPage.selection);
      if (!frame) {
        sendError("NO_SELECTION", "Select a frame to edit world settings.");
        return;
      }

      const config = loadSyncedConfig(frame);
      const updated = applyWorldSettings(config, message.payload);
      savePhysicsConfig(frame, updated);
      clearSimulationCache();
      sendSceneState();
      break;
    }

    case "SET_BODY_ASSIGNMENT": {
      const frame = getSelectedFrame(figma.currentPage.selection);
      if (!frame) {
        sendError("NO_SELECTION", "Select a frame to assign physics bodies.");
        return;
      }

      const config = loadSyncedConfig(frame);
      const result = applyBodyAssignment(
        config,
        message.payload.figmaNodeId,
        message.payload.figmaType,
        message.payload.assignment,
      );

      if (result.error) {
        sendError(result.error.code, result.error.message);
        return;
      }

      savePhysicsConfig(frame, result.config);
      if (
        message.payload.assignment !== "none" &&
        !loadLayoutSnapshot(frame)
      ) {
        captureAndSaveLayoutSnapshot(frame);
      }
      clearSimulationCache();
      sendSceneState();
      break;
    }

    case "UPDATE_BODY": {
      const frame = getSelectedFrame(figma.currentPage.selection);
      if (!frame) {
        sendError("NO_SELECTION", "Select a frame to edit body properties.");
        return;
      }

      const config = loadSyncedConfig(frame);
      const { figmaNodeId, ...patch } = message.payload;
      const result = applyBodyProperties(config, figmaNodeId, patch);

      if (result.error) {
        sendError(result.error.code, result.error.message);
        return;
      }

      savePhysicsConfig(frame, result.config);
      clearSimulationCache();
      sendSceneState();
      break;
    }

    case "BAKE_TO_MOTION": {
      const frame = getSelectedFrame(figma.currentPage.selection);
      if (!frame) {
        sendError("NO_SELECTION", "Select a frame to bake motion.");
        return;
      }

      isBaking = true;
      try {
        const config = loadConfigForOperation(frame);
        persistConfig(frame, config);
        const summary = executeBake(frame, config);
        persistConfig(frame, config);
        postToUi({ type: "BAKE_RESULT", payload: summary });
        sendSceneState();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Bake failed.";
        sendError("BAKE_FAILED", message);
      } finally {
        isBaking = false;
      }
      break;
    }

    case "RESET_SCENE": {
      const frame = getSelectedFrame(figma.currentPage.selection);
      if (!frame) {
        sendError("NO_SELECTION", "Select a frame to reset.");
        return;
      }

      try {
        const summary = executeReset(frame);
        postToUi({ type: "RESET_RESULT", payload: summary });
        sendSceneState();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Reset failed.";
        sendError("UNKNOWN", message);
      }
      break;
    }

    default: {
      const _exhaustive: never = message;
      void _exhaustive;
    }
  }
}

figma.ui.onmessage = (msg: UiToMainMessage) => {
  handleUiMessage(msg);
};

let isBaking = false;

figma.on("selectionchange", () => {
  if (isBaking) {
    return;
  }
  sendSceneState();
});

sendSceneState();
