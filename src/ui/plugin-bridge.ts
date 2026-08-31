import type { UiToMainMessage } from "../shared/messages/ui-to-main";

/** UI-thread helper for posting messages to the plugin main thread. */
export function postToPlugin(message: UiToMainMessage): void {
  parent.postMessage({ pluginMessage: message }, "*");
}
