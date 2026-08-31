import { PLUGIN_DATA_KEYS } from "../../shared/constants";

export const ALL_PLUGIN_DATA_KEYS = Object.values(PLUGIN_DATA_KEYS);

/** Clears every registered plugin-data key on the scene frame. Returns keys that had data. */
export function clearAllPluginData(frame: FrameNode): string[] {
  const cleared: string[] = [];

  for (const key of ALL_PLUGIN_DATA_KEYS) {
    if (frame.getPluginData(key)) {
      cleared.push(key);
    }
    frame.setPluginData(key, "");
  }

  return cleared;
}
