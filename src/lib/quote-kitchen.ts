import type { QuoteModel, QuoteParams } from "@/lib/quote-pricing";
import { uReturnLengths } from "@/lib/quote-pieces";
import { sinkLayouts } from "@/lib/quote-dimensions";

export type KitchenBox = {
  id: string;
  size: [number, number, number];
  center: [number, number, number];
  finish: "cabinet" | "handle" | "masonry" | "brick" | "appliance" | "glass";
};

/** Illustrations only: this helper must never be consumed by stone pricing. */
export function kitchenEnvironment(model: QuoteModel, p: QuoteParams): KitchenBox[] {
  if (model.counter) {
    if (model.counter.freestanding) return [];
    const h = Math.max(p.thickness + 1, p.height ?? 100), wallHeight = h - p.thickness;
    const boxes: KitchenBox[] = [];
    const wall = (id: string, size: KitchenBox["size"], center: KitchenBox["center"]) => boxes.push({ id, size, center, finish: "masonry" });
    const end = model.counter.passage ? Math.max(10, p.length - 80) : p.length - 12;
    wall("counter-mureta-main", [end - 6, wallHeight, 8], [(end + 6) / 2, -(h + p.thickness) / 2, p.depth - 13]);
    if (model.shape === "L" || model.shape === "U") {
      const lengths = model.shape === "U" ? uReturnLengths(p) : { left: Math.max(p.depth, p.returnLength), right: p.depth };
      const arm = model.shape === "U" ? Math.min(p.depth, p.length / 3) : p.depth;
      for (const [side, length, x] of [["left", lengths.left, arm - 13], ["right", lengths.right, p.length - arm + 13]] as const) {
        const run = length - p.depth - 6;
        if (run > 0) wall(`counter-mureta-${side}`, [8, wallHeight, run], [x, -(h + p.thickness) / 2, p.depth + run / 2]);
      }
    }
    // The illustrative wall may never pass through a basin or cooktop opening.
    const openings = p.sink === "none" ? [] : sinkLayouts(model, p).map((sink) => ({ x: sink.cx * 100, z: sink.cy * 100, w: sink.w * 100 + 2, d: sink.h * 100 + 2 }));
    if (model.counter.cooktop) openings.push({ x: p.length * 0.82, z: p.depth * 0.53, w: Math.min(48, p.length * 0.22) + 2, d: Math.min(42, p.depth * 0.7) + 2 });
    return boxes.flatMap((box) => {
      let regions = [{ x: box.center[0] - box.size[0] / 2, z: box.center[2] - box.size[2] / 2, w: box.size[0], d: box.size[2] }];
      for (const opening of openings) regions = regions.flatMap((region) => {
        const x0 = Math.max(region.x, opening.x - opening.w / 2), x1 = Math.min(region.x + region.w, opening.x + opening.w / 2);
        const z0 = Math.max(region.z, opening.z - opening.d / 2), z1 = Math.min(region.z + region.d, opening.z + opening.d / 2);
        if (x0 >= x1 || z0 >= z1) return [region];
        return [
          { x: region.x, z: region.z, w: x0 - region.x, d: region.d },
          { x: x1, z: region.z, w: region.x + region.w - x1, d: region.d },
          { x: x0, z: region.z, w: x1 - x0, d: z0 - region.z },
          { x: x0, z: z1, w: x1 - x0, d: region.z + region.d - z1 },
        ].filter((part) => part.w > 0 && part.d > 0);
      });
      return regions.map((region, index): KitchenBox => ({ ...box, id: `${box.id}-${index}`, size: [region.w, box.size[1], region.d], center: [region.x + region.w / 2, box.center[1], region.z + region.d / 2] }));
    });
  }
  if (!model.kitchen || model.kitchen.base === "suspensa" || model.kitchen.base === "pedra") return [];
  const boxes: KitchenBox[] = [];
  const h = p.height ?? 85, t = p.thickness;
  const add = (id: string, size: KitchenBox["size"], center: KitchenBox["center"], finish: KitchenBox["finish"]) => boxes.push({ id, size, center, finish });
  const cabinet = (prefix: string, x: number, z: number, w: number, d: number, clearSink = false) => {
    if (model.kitchen?.base === "alvenaria") {
      add(`${prefix}-wall-l`, [8, h - t, d], [x + 4, -(h + t) / 2, z + d / 2], "masonry");
      add(`${prefix}-wall-r`, [8, h - t, d], [x + w - 4, -(h + t) / 2, z + d / 2], "masonry");
      return;
    }
    const bodyH = h - t - 8, bodyY = -(h + t) / 2 + 4;
    if (clearSink && ["sobrepor", "embutir", "semi-encaixe", "esculpida", "corrida"].includes(p.sink)) {
      let regions = [{ x, z, w, d }];
      for (const sink of sinkLayouts(model, p)) {
        const opening = { x0: sink.cx * 100 - sink.w * 50 - 1, x1: sink.cx * 100 + sink.w * 50 + 1, z0: sink.cy * 100 - sink.h * 50 - 1, z1: sink.cy * 100 + sink.h * 50 + 1 };
        regions = regions.flatMap((region) => {
          const rx1 = region.x + region.w, rz1 = region.z + region.d;
          const sx0 = Math.max(region.x, opening.x0), sx1 = Math.min(rx1, opening.x1);
          const sz0 = Math.max(region.z, opening.z0), sz1 = Math.min(rz1, opening.z1);
          if (sx0 >= sx1 || sz0 >= sz1) return [region];
          return [
            { x: region.x, z: region.z, w: sx0 - region.x, d: region.d },
            { x: sx1, z: region.z, w: rx1 - sx1, d: region.d },
            { x: sx0, z: region.z, w: sx1 - sx0, d: sz0 - region.z },
            { x: sx0, z: sz1, w: sx1 - sx0, d: rz1 - sz1 },
          ].filter((part) => part.w > 0 && part.d > 0);
        });
      }
      regions.forEach((region, index) => add(`${prefix}-body-${index}`, [region.w, bodyH, region.d], [region.x + region.w / 2, bodyY, region.z + region.d / 2], "cabinet"));
    } else {
      add(`${prefix}-body`, [w, bodyH, d], [x + w / 2, bodyY, z + d / 2], "cabinet");
    }
    const count = Math.max(1, Math.ceil(w / 55));
    for (let i = 0; i < count; i++) {
      const width = w / count;
      add(`${prefix}-door-${i}`, [width - 1, h - t - 12, 1.5], [x + width * (i + 0.5), -(h + t) / 2 + 4, z + d / 2 + d / 2 + 0.7], "cabinet");
      add(`${prefix}-handle-${i}`, [Math.min(14, width / 2), 1, 1.5], [x + width * (i + 0.5), -12, z + d + 2], "handle");
    }
  };
  const w = Math.max(20, p.length - 6 - (model.kitchen.feature === "lavadora" ? Math.min(65, p.length * 0.35) : model.kitchen.feature === "bracinho" ? Math.min(60, p.length * 0.3) : 0));
  cabinet("main", 3, 3, w, p.depth - 8, true);
  if (model.shape === "L") cabinet("return", 3, p.depth, p.depth - 6, Math.max(10, p.returnLength - p.depth - 3));
  if (model.shape === "U") {
    const arm = Math.min(p.depth, p.length / 3), { left, right } = uReturnLengths(p);
    cabinet("return-left", 3, p.depth, arm - 6, left - p.depth - 3);
    cabinet("return-right", p.length - arm + 3, p.depth, arm - 6, right - p.depth - 3);
  }
  if (model.kitchen.feature === "lavadora") {
    const width = Math.min(60, p.length * 0.3), x = p.length - width / 2 - 3;
    add("washer", [width, h - 5, p.depth - 8], [x, -(h + 5) / 2, p.depth / 2], "appliance");
    add("washer-controls", [width - 4, 10, 1], [x, -12, p.depth - 3], "glass");
  }
  if (model.kitchen.feature === "churrasqueira") {
    add("barbecue", [65, h + 95, p.depth], [-38, (95 - h) / 2, p.depth / 2], "brick");
    add("barbecue-opening", [48, 35, 2], [-38, 42, p.depth + 1], "glass");
    for (let row = 0; row < 18; row++) {
      const y = -h + 10 + row * (h + 85) / 18;
      if (y > 23 && y < 62) continue;
      add(`brick-joint-${row}`, [65, 0.6, 0.4], [-38, y, p.depth + 0.3], "masonry");
      for (let column = 0; column < 3; column++) add(`brick-seam-${row}-${column}`, [0.6, 9, 0.4], [-65 + column * 22 + (row % 2) * 10, y + 4.5, p.depth + 0.3], "masonry");
    }
    for (let i = 0; i < 7; i++) add(`grill-${i}`, [45, 0.7, 0.7], [-38, 28 + i * 2, p.depth + 2], "handle");
  }
  return boxes;
}