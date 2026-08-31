import type { SceneBody } from "./simulation-scene";

export const FRAME_WALL_BODY_IDS = {
  top: "__frame-wall-top",
  bottom: "__frame-wall-bottom",
  left: "__frame-wall-left",
  right: "__frame-wall-right",
} as const;

export const DEFAULT_FRAME_WALL_THICKNESS = 24;

export interface FrameWallOptions {
  frameWidth: number;
  frameHeight: number;
  thickness?: number;
  friction?: number;
  restitution?: number;
}

/**
 * Builds four synthetic static rectangles along the frame edges.
 * Coordinates are frame-local (origin top-left, Y down).
 */
export function buildFrameWallBodies(options: FrameWallOptions): SceneBody[] {
  const thickness = options.thickness ?? DEFAULT_FRAME_WALL_THICKNESS;
  const friction = options.friction ?? 0.8;
  const restitution = options.restitution ?? 0.1;
  const { frameWidth: w, frameHeight: h } = options;
  const half = thickness / 2;

  const walls: Array<{ id: string; cx: number; cy: number; width: number; height: number }> = [
    { id: FRAME_WALL_BODY_IDS.top, cx: w / 2, cy: -half, width: w, height: thickness },
    {
      id: FRAME_WALL_BODY_IDS.bottom,
      cx: w / 2,
      cy: h + half,
      width: w,
      height: thickness,
    },
    { id: FRAME_WALL_BODY_IDS.left, cx: -half, cy: h / 2, width: thickness, height: h },
    {
      id: FRAME_WALL_BODY_IDS.right,
      cx: w + half,
      cy: h / 2,
      width: thickness,
      height: h,
    },
  ];

  return walls.map((wall) => ({
    bodyId: wall.id,
    figmaNodeId: "",
    role: "static" as const,
    shape: "rectangle" as const,
    centerX: wall.cx,
    centerY: wall.cy,
    width: wall.width,
    height: wall.height,
    rotationDegrees: 0,
    corners: rectangleCorners(wall.cx, wall.cy, wall.width, wall.height, 0),
    mass: 0,
    friction,
    restitution,
    synthetic: true,
  }));
}

function rectangleCorners(
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  rotationDegrees: number,
): { x: number; y: number }[] {
  const halfW = width / 2;
  const halfH = height / 2;
  const radians = (rotationDegrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  const locals = [
    { x: -halfW, y: -halfH },
    { x: halfW, y: -halfH },
    { x: halfW, y: halfH },
    { x: -halfW, y: halfH },
  ];

  return locals.map((local) => ({
    x: centerX + cos * local.x + sin * local.y,
    y: centerY - sin * local.x + cos * local.y,
  }));
}
