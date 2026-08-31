/** Legacy debug layer — cleared on reset so older plugin builds don't leave junk on the frame. */
export const COLLIDER_DEBUG_LAYER_NAME = "__physics_collider_debug__";

export function clearColliderDebugOverlay(frame: FrameNode): void {
  const existing = frame.findOne(
    (node) => node.name === COLLIDER_DEBUG_LAYER_NAME,
  ) as SceneNode | null;
  existing?.remove();
}
