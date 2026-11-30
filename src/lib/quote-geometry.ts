import type { ModelShape } from "@/lib/quote-pricing";

export type Point2 = [number, number];

/**
 * Returns the countertop footprint in meters. The polygon describes the actual
 * plan-view outline used by the 3D preview, so its area can be checked against pricing.
 */
export function getCountertopOutline(
  shape: ModelShape,
  lengthCm: number,
  depthCm: number,
  returnLengthCm: number,
): Point2[] {
  const width = Math.max(0.01, lengthCm / 100);
  const depth = Math.max(0.01, depthCm / 100);
  const extension = Math.max(0, (returnLengthCm - depthCm) / 100);
  const left = -width / 2;
  const right = width / 2;
  const back = -depth / 2;
  const front = depth / 2;

  if ((shape === "L" || shape === "U") && extension <= 0.001) {
    return [[left, back], [right, back], [right, front], [left, front]];
  }

  if (shape === "L") {
    const arm = Math.min(depth, width);
    return [
      [left, back - extension],
      [left + arm, back - extension],
      [left + arm, back],
      [right, back],
      [right, front],
      [left, front],
    ];
  }

  if (shape === "U") {
    const arm = Math.min(depth, width / 2);
    return [
      [left, back - extension],
      [left + arm, back - extension],
      [left + arm, back],
      [right - arm, back],
      [right - arm, back - extension],
      [right, back - extension],
      [right, front],
      [left, front],
    ];
  }

  if (shape === "canto-reto") {
    return [
      [left, back],
      [right, back],
      [left, front],
    ];
  }

  if (shape === "canto-redondo") {
    const points: Point2[] = [[left, back], [right, back]];
    const segments = 64;
    for (let index = 1; index <= segments; index += 1) {
      const angle = (Math.PI / 2) * (index / segments);
      points.push([left + width * Math.cos(angle), back + depth * Math.sin(angle)]);
    }
    return points;
  }

  return [
    [left, back],
    [right, back],
    [right, front],
    [left, front],
  ];
}

export function polygonArea(points: Point2[]): number {
  if (points.length < 3) return 0;
  let twiceArea = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    if (!current || !next) continue;
    twiceArea += current[0] * next[1] - next[0] * current[1];
  }
  return Math.abs(twiceArea) / 2;
}

export type AccessoryBounds = {
  x: number;
  z: number;
  width: number;
  depth: number;
};

export type AccessoryLayout = {
  sink: AccessoryBounds;
  cooktop: AccessoryBounds;
  hasSink: boolean;
  hasCooktop: boolean;
  overlaps: boolean;
};

function clampCenter(offset: number, span: number, accessorySize: number): number {
  const limit = Math.max(0, span / 2 - accessorySize / 2 - 0.035);
  return Math.min(limit, Math.max(-limit, offset));
}

/**
 * Resolves the sink and cooktop to the usable front deck. Positions are stored
 * in centimeters in the quote and returned in meters for Three.js.
 */
export function getAccessoryLayout(input: {
  length: number;
  depth: number;
  sinkEnabled: boolean;
  sinkWidth: number;
  sinkDepth: number;
  sinkOffsetX: number;
  sinkOffsetZ: number;
  cooktopEnabled: boolean;
  cooktopWidth: number;
  cooktopDepth: number;
  cooktopOffsetX: number;
  cooktopOffsetZ: number;
}): AccessoryLayout {
  const length = Math.max(0.12, input.length / 100);
  const depth = Math.max(0.12, input.depth / 100);
  const sinkWidth = Math.min(Math.max(0.12, input.sinkWidth / 100), Math.max(0.12, length - 0.08));
  const sinkDepth = Math.min(Math.max(0.12, input.sinkDepth / 100), Math.max(0.12, depth - 0.08));
  const cooktopWidth = Math.min(Math.max(0.12, input.cooktopWidth / 100), Math.max(0.12, length - 0.08));
  const cooktopDepth = Math.min(Math.max(0.12, input.cooktopDepth / 100), Math.max(0.12, depth - 0.08));

  const sink = {
    x: clampCenter(input.sinkOffsetX / 100, length, sinkWidth),
    z: clampCenter(input.sinkOffsetZ / 100, depth, sinkDepth),
    width: sinkWidth,
    depth: sinkDepth,
  };
  const cooktop = {
    x: clampCenter(input.cooktopOffsetX / 100, length, cooktopWidth),
    z: clampCenter(input.cooktopOffsetZ / 100, depth, cooktopDepth),
    width: cooktopWidth,
    depth: cooktopDepth,
  };

  const gap = 0.06;
  const overlaps =
    input.sinkEnabled &&
    input.cooktopEnabled &&
    Math.abs(sink.x - cooktop.x) < (sink.width + cooktop.width) / 2 + gap &&
    Math.abs(sink.z - cooktop.z) < (sink.depth + cooktop.depth) / 2 + gap;

  return {
    sink,
    cooktop,
    hasSink: input.sinkEnabled,
    hasCooktop: input.cooktopEnabled,
    overlaps,
  };
}
