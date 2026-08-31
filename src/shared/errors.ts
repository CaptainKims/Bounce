export type PluginErrorCode =
  | "NO_SELECTION"
  | "MULTIPLE_SELECTION"
  | "NOT_A_FRAME"
  | "NESTED_FRAME"
  | "NODE_NOT_FOUND"
  | "UNSUPPORTED_NODE"
  | "MOTION_UNAVAILABLE"
  | "BAKE_FAILED"
  | "INVALID_CONFIG"
  | "UNKNOWN";

export interface PluginError {
  code: PluginErrorCode;
  message: string;
}

export function createError(
  code: PluginErrorCode,
  message: string,
): PluginError {
  return { code, message };
}
