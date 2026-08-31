/** Plugin namespace for sharedPluginData (future cross-plugin use). */
export const PLUGIN_NAMESPACE = "figma-physics";

/** Keys for pluginData stored on the scene frame node. */
export const PLUGIN_DATA_KEYS = {
  physicsConfig: "physics-config",
  bakeManifest: "bake-manifest",
  layoutSnapshot: "layout-snapshot",
} as const;

/** Prefix for Motion track IDs owned by this plugin. */
export const MOTION_TRACK_ID_PREFIX = "figma-physics:";
