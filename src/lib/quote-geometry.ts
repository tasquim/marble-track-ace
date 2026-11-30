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
