import type { QuoteModel, QuoteParams } from "@/lib/quote-pricing";
import { sinkLayouts } from "@/lib/quote-dimensions";
import type { KitchenBox } from "@/lib/quote-kitchen";

type Region = { x: number; z: number; w: number; d: number };
const insetSinks = ["sobrepor", "embutir", "semi-encaixe", "esculpida", "corrida"];

/** Illustrative bathroom furniture only; stone tops, supports, shelves and steps are priced elsewhere. */
export function bathroomEnvironment(model: QuoteModel, p: QuoteParams): KitchenBox[] {
  const config = model.bathroom;
  if (!config) return [];
  const boxes: KitchenBox[] = [];
  const h = p.height ?? 80, t = p.thickness;
  const add = (id: string, size: KitchenBox["size"], center: KitchenBox["center"], finish: KitchenBox["finish"]) => {
    if (size.every((value) => value > 0)) boxes.push({ id, size, center, finish });
  };
  if (config.base === "gabinete") {
    let regions: Region[] = [{ x: 3, z: 3, w: Math.max(0, p.length - 6), d: Math.max(0, p.depth - 8) }];
    if (insetSinks.includes(p.sink)) {
      for (const sink of sinkLayouts(model, p)) {
        const opening = {
          x0: (sink.cx - sink.w / 2) * 100 - 1,
          x1: (sink.cx + sink.w / 2) * 100 + 1,
          z0: (sink.cy - sink.h / 2) * 100 - 1,
          z1: (sink.cy + sink.h / 2) * 100 + 1,
        };
        regions = regions.flatMap((region) => {
          const rx1 = region.x + region.w, rz1 = region.z + region.d;
          const x0 = Math.max(region.x, opening.x0), x1 = Math.min(rx1, opening.x1);
          const z0 = Math.max(region.z, opening.z0), z1 = Math.min(rz1, opening.z1);
          if (x0 >= x1 || z0 >= z1) return [region];
          return [
            { x: region.x, z: region.z, w: x0 - region.x, d: region.d },
            { x: x1, z: region.z, w: rx1 - x1, d: region.d },
            { x: x0, z: region.z, w: x1 - x0, d: z0 - region.z },
            { x: x0, z: z1, w: x1 - x0, d: rz1 - z1 },
          ].filter((part) => part.w > 0 && part.d > 0);
        });
      }
    }
    const bodyH = h - t - 8, bodyY = -(h + t) / 2 + 4;
    regions.forEach((region, index) => add(`body-${index}`, [region.w, bodyH, region.d], [region.x + region.w / 2, bodyY, region.z + region.d / 2], "cabinet"));
    const doors = Math.max(1, Math.ceil(p.length / 55));
    for (let i = 0; i < doors; i++) {
      const width = p.length / doors;
      add(`door-${i}`, [width - 1, h - t - 12, 1.5], [width * (i + 0.5), -(h + t) / 2 + 4, p.depth - 2.2], "cabinet");
      add(`door-handle-${i}`, [Math.min(14, width / 2), 1, 1.5], [width * (i + 0.5), -12, p.depth], "handle");
    }
  }
  if (config.base === "pes-inox") {
    for (const x of [6, p.length - 6]) for (const z of [6, p.depth - 6])
      add(`leg-${x}-${z}`, [2, h - t, 2], [x, -(h + t) / 2, z], "handle");
  }
  if (config.base === "mao-francesa") {
    for (const x of [15, p.length - 15]) {
      add(`bracket-wall-${x}`, [3, h * 0.55, 3], [x, -h * 0.275, 2], "handle");
      add(`bracket-arm-${x}`, [3, 3, p.depth - 5], [x, -h * 0.42, p.depth / 2], "handle");
    }
  }
  if (config.mirror) {
    const layouts = sinkLayouts(model, p);
    const mirrors = config.mirror === "corrido" ? [{ cx: p.length / 200, w: p.length * 0.9 / 100 }] : layouts.map((sink) => ({ cx: sink.cx, w: Math.min(0.55, sink.w * 1.15) }));
    mirrors.forEach((mirror, index) => add(`mirror-${index}`, [mirror.w * 100, 55, 1.5], [mirror.cx * 100, 52, -1.5], "glass"));
  }
  if (config.towel) {
    const width = Math.min(35, p.length * 0.4);
    add("towel-bar", [width, 1.5, 1.5], [p.length / 2, -Math.max(5, p.skirt / 2), p.depth + 4], "handle");
    for (const x of [p.length / 2 - width / 2, p.length / 2 + width / 2]) add(`towel-mount-${x}`, [1.5, 1.5, 5], [x, -Math.max(5, p.skirt / 2), p.depth + 1.5], "handle");
  }
  return boxes;
}
