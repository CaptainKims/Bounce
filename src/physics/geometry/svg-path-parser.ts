import type { Vector2 } from "../coordinates/types";

export type PathCommand =
  | { type: "M"; x: number; y: number }
  | { type: "L"; x: number; y: number }
  | { type: "Q"; x0: number; y0: number; x: number; y: number }
  | { type: "C"; x0: number; y0: number; x1: number; y1: number; x: number; y: number }
  | { type: "Z" };

const COMMAND_PATTERN = /([MLQZCz])/g;

function readNumbers(source: string, start: number): { numbers: number[]; next: number } {
  const numbers: number[] = [];
  let index = start;

  while (index < source.length) {
    while (index < source.length && (source[index] === " " || source[index] === ",")) {
      index += 1;
    }
    if (index >= source.length || /[MLQZCz]/.test(source[index]!)) {
      break;
    }

    const match = source.slice(index).match(/^-?\d*\.?\d+(?:e[-+]?\d+)?/i);
    if (!match) {
      break;
    }

    numbers.push(Number.parseFloat(match[0]!));
    index += match[0]!.length;
  }

  return { numbers, next: index };
}

/** Parses a Figma-compatible SVG path string (absolute M/L/Q/C/Z only). */
export function parseSvgPath(data: string): PathCommand[] {
  const commands: PathCommand[] = [];
  const tokens = data.trim().split(COMMAND_PATTERN).map((token) => token.trim());

  let index = 0;
  while (index < tokens.length) {
    const commandToken = tokens[index];
    index += 1;
    if (!commandToken) {
      continue;
    }

    const command = commandToken.toUpperCase();
    const payload = tokens[index] ?? "";
    index += 1;
    const { numbers } = readNumbers(payload, 0);

    if (command === "M" && numbers.length >= 2) {
      commands.push({ type: "M", x: numbers[0]!, y: numbers[1]! });
      for (let i = 2; i + 1 < numbers.length; i += 2) {
        commands.push({ type: "L", x: numbers[i]!, y: numbers[i + 1]! });
      }
      continue;
    }

    if (command === "L") {
      for (let i = 0; i + 1 < numbers.length; i += 2) {
        commands.push({ type: "L", x: numbers[i]!, y: numbers[i + 1]! });
      }
      continue;
    }

    if (command === "Q") {
      for (let i = 0; i + 3 < numbers.length; i += 4) {
        commands.push({
          type: "Q",
          x0: numbers[i]!,
          y0: numbers[i + 1]!,
          x: numbers[i + 2]!,
          y: numbers[i + 3]!,
        });
      }
      continue;
    }

    if (command === "C") {
      for (let i = 0; i + 5 < numbers.length; i += 6) {
        commands.push({
          type: "C",
          x0: numbers[i]!,
          y0: numbers[i + 1]!,
          x1: numbers[i + 2]!,
          y1: numbers[i + 3]!,
          x: numbers[i + 4]!,
          y: numbers[i + 5]!,
        });
      }
      continue;
    }

    if (command === "Z") {
      commands.push({ type: "Z" });
    }
  }

  return commands;
}

function distance(a: Vector2, b: Vector2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function lerp(a: Vector2, b: Vector2, t: number): Vector2 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

function flattenQuadratic(
  start: Vector2,
  control: Vector2,
  end: Vector2,
  tolerance: number,
  output: Vector2[],
): void {
  const mid = lerp(lerp(start, control, 0.5), lerp(control, end, 0.5), 0.5);
  if (distance(start, end) <= tolerance) {
    output.push(end);
    return;
  }

  if (distance(mid, lerp(start, end, 0.5)) <= tolerance) {
    output.push(end);
    return;
  }

  const leftControl = lerp(start, control, 0.5);
  const rightControl = lerp(control, end, 0.5);
  const center = lerp(leftControl, rightControl, 0.5);
  flattenQuadratic(start, leftControl, center, tolerance, output);
  flattenQuadratic(center, rightControl, end, tolerance, output);
}

function flattenCubic(
  start: Vector2,
  c0: Vector2,
  c1: Vector2,
  end: Vector2,
  tolerance: number,
  output: Vector2[],
): void {
  const mid = lerp(
    lerp(lerp(start, c0, 0.5), lerp(c0, c1, 0.5), 0.5),
    lerp(lerp(c0, c1, 0.5), lerp(c1, end, 0.5), 0.5),
    0.5,
  );

  if (distance(start, end) <= tolerance || distance(mid, lerp(start, end, 0.5)) <= tolerance) {
    output.push(end);
    return;
  }

  const startC0 = lerp(start, c0, 0.5);
  const c0c1 = lerp(c0, c1, 0.5);
  const c1End = lerp(c1, end, 0.5);
  const leftMid = lerp(startC0, c0c1, 0.5);
  const rightMid = lerp(c0c1, c1End, 0.5);
  const center = lerp(leftMid, rightMid, 0.5);

  flattenCubic(start, startC0, leftMid, center, tolerance, output);
  flattenCubic(center, rightMid, c1End, end, tolerance, output);
}

/** Flattens path commands into polyline subpaths in node-local space. */
export function flattenPathToSubpaths(
  commands: readonly PathCommand[],
  tolerance = 0.5,
): Vector2[][] {
  const subpaths: Vector2[][] = [];
  let current: Vector2[] = [];
  let cursor: Vector2 | null = null;

  const startSubpath = (point: Vector2) => {
    if (current.length > 0) {
      subpaths.push(current);
    }
    current = [point];
    cursor = point;
  };

  for (const command of commands) {
    if (command.type === "M") {
      startSubpath({ x: command.x, y: command.y });
      continue;
    }

    if (!cursor) {
      continue;
    }

    if (command.type === "L") {
      cursor = { x: command.x, y: command.y };
      current.push(cursor);
      continue;
    }

    if (command.type === "Q") {
      const end = { x: command.x, y: command.y };
      const control = { x: command.x0, y: command.y0 };
      flattenQuadratic(cursor, control, end, tolerance, current);
      cursor = end;
      continue;
    }

    if (command.type === "C") {
      const end = { x: command.x, y: command.y };
      const c0 = { x: command.x0, y: command.y0 };
      const c1 = { x: command.x1, y: command.y1 };
      flattenCubic(cursor, c0, c1, end, tolerance, current);
      cursor = end;
      continue;
    }

    if (command.type === "Z" && current.length > 0) {
      const start = current[0]!;
      current.push({ x: start.x, y: start.y });
      cursor = { x: start.x, y: start.y };
    }
  }

  if (current.length > 0) {
    subpaths.push(current);
  }

  return subpaths;
}
