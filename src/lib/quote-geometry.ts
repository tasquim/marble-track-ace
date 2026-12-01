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
      [left, back],
      [right, back],
      [right, front],
      [left + arm, front],
      [left + arm, front + extension],
      [left, front + extension],
    ];
  }

  if (shape === "U") {
    const arm = Math.min(depth, width / 2);
    return [
      [left, back],
      [right, back],
      [right, front + extension],
      [right - arm, front + extension],
      [right - arm, front],
      [left + arm, front],
      [left + arm, front + extension],
      [left, front + extension],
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
  sinkFits: boolean;
  cooktopFits: boolean;
  fitsFootprint: boolean;
  overlaps: boolean;
  isValid: boolean;
};

function getFootprintBounds(points: Point2[]) {
  const xs = points.map(([x]) => x);
  const zs = points.map(([, z]) => z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
}

function clampCenter(offset: number, min: number, max: number, accessorySize: number): number {
  const minCenter = min + accessorySize / 2 + 0.035;
  const maxCenter = max - accessorySize / 2 - 0.035;
  if (minCenter > maxCenter) return (min + max) / 2;
  return Math.min(maxCenter, Math.max(minCenter, offset));
}

function isPointInPolygon(point: Point2, polygon: Point2[]): boolean {
  const [x, z] = point;
  let inside = false;

  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const current = polygon[index];
    const prior = polygon[previous];
    if (!current || !prior) continue;

    const [x1, z1] = prior;
    const [x2, z2] = current;
    const cross = (x - x1) * (z2 - z1) - (z - z1) * (x2 - x1);
    const withinSegment =
      Math.abs(cross) < 1e-9 &&
      x >= Math.min(x1, x2) - 1e-9 &&
      x <= Math.max(x1, x2) + 1e-9 &&
      z >= Math.min(z1, z2) - 1e-9 &&
      z <= Math.max(z1, z2) + 1e-9;
    if (withinSegment) return true;

    const crossesRay = (z1 > z) !== (z2 > z) && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1;
    if (crossesRay) inside = !inside;
  }

  return inside;
}

/**
 * Checks the full accessory rectangle, expanded by a safety margin, against
 * the real polygon footprint. Sampling at a small fixed interval also catches
 * concave notches such as the open center of a U-shaped countertop.
 */
function isAccessoryInsideFootprint(
  accessory: AccessoryBounds,
  footprint: Point2[],
  clearance = 0.035,
): boolean {
  const left = accessory.x - accessory.width / 2 - clearance;
  const right = accessory.x + accessory.width / 2 + clearance;
  const back = accessory.z - accessory.depth / 2 - clearance;
  const front = accessory.z + accessory.depth / 2 + clearance;
  const step = 0.025;
  const xSteps = Math.max(1, Math.ceil((right - left) / step));
  const zSteps = Math.max(1, Math.ceil((front - back) / step));

  for (let xIndex = 0; xIndex <= xSteps; xIndex += 1) {
    const x = left + ((right - left) * xIndex) / xSteps;
    for (let zIndex = 0; zIndex <= zSteps; zIndex += 1) {
      const z = back + ((front - back) * zIndex) / zSteps;
      if (!isPointInPolygon([x, z], footprint)) return false;
    }
  }

  return true;
}

/**
 * Resolves the sink and cooktop against the complete countertop footprint.
 * Positions are stored in centimeters in the quote and returned in meters for Three.js.
 */
export function getAccessoryLayout(input: {
  shape: ModelShape;
  length: number;
  depth: number;
  returnLength: number;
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
  const footprint = getCountertopOutline(input.shape, input.length, input.depth, input.returnLength);
  const bounds = getFootprintBounds(footprint);
  const sinkWidth = Math.min(Math.max(0.12, input.sinkWidth / 100), Math.max(0.12, length - 0.08));
  const sinkDepth = Math.min(Math.max(0.12, input.sinkDepth / 100), Math.max(0.12, depth - 0.08));
  const cooktopWidth = Math.min(Math.max(0.12, input.cooktopWidth / 100), Math.max(0.12, length - 0.08));
  const cooktopDepth = Math.min(Math.max(0.12, input.cooktopDepth / 100), Math.max(0.12, depth - 0.08));

  const sink = {
    x: clampCenter(input.sinkOffsetX / 100, bounds.minX, bounds.maxX, sinkWidth),
    z: clampCenter(input.sinkOffsetZ / 100, bounds.minZ, bounds.maxZ, sinkDepth),
    width: sinkWidth,
    depth: sinkDepth,
  };
  const cooktop = {
    x: clampCenter(input.cooktopOffsetX / 100, bounds.minX, bounds.maxX, cooktopWidth),
    z: clampCenter(input.cooktopOffsetZ / 100, bounds.minZ, bounds.maxZ, cooktopDepth),
    width: cooktopWidth,
    depth: cooktopDepth,
  };

  const sinkFits = !input.sinkEnabled || isAccessoryInsideFootprint(sink, footprint);
  const cooktopFits = !input.cooktopEnabled || isAccessoryInsideFootprint(cooktop, footprint);
  const gap = 0.06;
  const overlaps =
    input.sinkEnabled &&
    input.cooktopEnabled &&
    Math.abs(sink.x - cooktop.x) < (sink.width + cooktop.width) / 2 + gap &&
    Math.abs(sink.z - cooktop.z) < (sink.depth + cooktop.depth) / 2 + gap;
  const fitsFootprint = sinkFits && cooktopFits;

  return {
    sink,
    cooktop,
    hasSink: input.sinkEnabled,
    hasCooktop: input.cooktopEnabled,
    sinkFits,
    cooktopFits,
    fitsFootprint,
    overlaps,
    isValid: fitsFootprint && !overlaps,
  };
}


/**
 * Normalizes the planar UVs of an extruded countertop so its top face uses
 * the complete stone photograph instead of sampling a tiny area based on
 * dimensions expressed in meters.
 *
 * The extrusion's local X/Y axes are the countertop plan; local Z is thickness.
 * The same projection also gives the narrow side walls a continuous stone tone.
 */
export function normalizeCountertopTextureUvs<T extends import("three").BufferGeometry>(geometry: T): T {
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  const positions = geometry.getAttribute("position");
  const uvs = geometry.getAttribute("uv");

  if (!bounds || !positions || !uvs || positions.count !== uvs.count) {
    throw new Error("Não foi possível preparar as coordenadas da textura da bancada.");
  }

  const width = Math.max(0.0001, bounds.max.x - bounds.min.x);
  const depth = Math.max(0.0001, bounds.max.y - bounds.min.y);

  for (let index = 0; index < positions.count; index += 1) {
    uvs.setXY(
      index,
      (positions.getX(index) - bounds.min.x) / width,
      (positions.getY(index) - bounds.min.y) / depth,
    );
  }

  uvs.needsUpdate = true;
  return geometry;
}
