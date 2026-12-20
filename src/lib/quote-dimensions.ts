import type { ModelShape, QuoteModel, QuoteParams } from "@/lib/quote-pricing";
import { isAssemblyShape, sideSkirtSegments, uReturnLengths, steppedRange } from "@/lib/quote-pieces";

export type DimensionPoint = [number, number, number];
export type QuoteDimension = {
  id: string;
  cm: number;
  start: DimensionPoint;
  end: DimensionPoint;
  offset: DimensionPoint;
};

export function dimensionText(cm: number): string {
  return cm >= 100
    ? `${(cm / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`
    : `${cm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} cm`;
}

/** All coordinates share the countertop's local origin and centimetre parameters. */
export function quoteDimensions(shape: ModelShape, p: QuoteParams, model?: QuoteModel): QuoteDimension[] {
  const l = p.length / 100, d = p.depth / 100;
  const r = shape === "L" ? Math.max(d, p.returnLength / 100) : d;
  const t = p.thickness / 100;
  if (isAssemblyShape(shape)) {
    const h = (p.height ?? 80) / 100;
    const steps = Math.max(1, Math.min(20, Math.floor(p.steps ?? 4)));
    const top = shape === "vertical" ? d : shape === "escada" ? h * steps : shape === "mesa" ? 0 : h;
    const totalDepth = shape === "escada" ? d * steps : shape === "vertical" ? t : d;
    const dimensions: QuoteDimension[] = [
      { id: "length", cm: p.length, start: [0, top, 0], end: [l, top, 0], offset: [0, 0.12, -0.15] },
      { id: "depth", cm: p.depth, start: [l, shape === "vertical" ? 0 : top, 0], end: shape === "vertical" ? [l, d, 0] : [l, top, d], offset: [0.2, 0.08, 0] },
      { id: "thickness", cm: p.thickness, start: [0, top, 0], end: shape === "vertical" ? [0, top, t] : [0, top - t, 0], offset: [-0.18, 0.05, 0] },
    ];
    if (shape !== "vertical") dimensions.push({ id: "height", cm: (p.height ?? 80) * (shape === "escada" ? steps : 1),
      start: [0, shape === "mesa" ? -h : 0, totalDepth], end: [0, top, totalDepth], offset: [-0.2, 0, 0.12] });
    if (shape === "escada") dimensions.push(
      { id: "total-depth", cm: p.depth * steps, start: [l, 0, 0], end: [l, 0, totalDepth], offset: [0.26, 0, 0] },
      { id: "step-height", cm: p.height ?? 80, start: [l, 0, totalDepth], end: [l, h, totalDepth], offset: [0.2, 0.06, 0.16] },
    );
    return dimensions;
  }
  const back = p.backsplash / 100;
  const dimensions: QuoteDimension[] = [
    { id: "length", cm: p.length, start: [0, back, 0], end: [l, back, 0], offset: [0, 0.1, -0.17] },
    { id: "depth", cm: p.depth, start: [l, 0, 0], end: [l, 0, d], offset: [0.2, 0.08, 0] },
    { id: "thickness", cm: p.thickness, start: [0, -t, 0], end: [0, 0, 0], offset: [-0.2, 0, -0.08] },
  ];
  if (shape === "L") {
    dimensions.push(
      { id: "return-total", cm: r * 100, start: [0, back, 0], end: [0, back, r], offset: [-0.22, 0.1, 0] },
      { id: "return-inner", cm: (r - d) * 100, start: [d, 0, d], end: [d, 0, r], offset: [0.22, 0.07, 0] },
      { id: "return-depth", cm: p.depth, start: [0, 0, r], end: [d, 0, r], offset: [0, 0.07, 0.2] },
    );
  }
  if (shape === "U") {
    const { left, right } = uReturnLengths(p);
    dimensions.push(
      { id: "return-left", cm: left, start: [0, back, 0], end: [0, back, left / 100], offset: [-0.24, 0.1, 0] },
      { id: "return-right", cm: right, start: [l, back, 0], end: [l, back, right / 100], offset: [0.24, 0.1, 0] },
    );
  }
  if (shape === "acoplada") dimensions.push({ id: "table-length", cm: p.returnLength, start: [l, 0, d], end: [l + p.returnLength / 100, 0, d], offset: [0, 0.1, 0.2] });
  if (back > 0) dimensions.push({ id: "backsplash", cm: p.backsplash,
    start: [l, 0, 0], end: [l, back, 0], offset: [0.2, 0, -0.14] });
  if (p.skirt > 0) {
    // The first front vertex is also on the perimeter of triangular/rounded corners.
    const x = l;
    const z = shape.startsWith("canto") ? 0 : d;
    dimensions.push({ id: "skirt", cm: p.skirt, start: [x, -p.skirt / 100, z],
      end: [x, 0, z], offset: [0.24, 0, 0.2] });
  }
  if (p.sideSkirt > 0) sideSkirtSegments(shape, p).forEach((segment) => {
    const [x, z] = segment.start;
    dimensions.push({ id: `side-skirt-${segment.id}`, cm: p.sideSkirt,
      start: [x / 100, -p.sideSkirt / 100, z / 100], end: [x / 100, 0, z / 100],
      offset: [segment.id === "left" ? -0.24 : 0.24, 0, 0.08] });
  });
  if (model?.counter || ["torre", "piano", "piano-duplo", "cascata", "prateleira", "degrau", "degrau-duplo", "acoplada", "gabinete"].includes(shape)) dimensions.push({ id: "height", cm: p.height ?? 80,
    start: [0, -(p.height ?? 80) / 100, d], end: [0, 0, d], offset: [-0.2, 0, 0.15] });
  if (model?.counter?.twoLevels) {
    const shelfDepth = Math.min(25, p.depth * 0.35);
    dimensions.push({ id: "upper-depth", cm: shelfDepth, start: [l, back + t, -shelfDepth / 100], end: [l, back + t, 0], offset: [0.2, 0.1, 0] });
  }
  if (model?.counter?.passage) dimensions.push({ id: "passage", cm: Math.min(80, Math.max(0, p.length - 10)), start: [Math.max(10, p.length - 80) / 100, -(p.height ?? 100) / 100, d], end: [l, -(p.height ?? 100) / 100, d], offset: [0, 0, 0.2] });
  return dimensions.filter((dimension) => dimension.cm > 0);
}

export type SinkLayout = { cx: number; cy: number; w: number; h: number; faucetZ: number };

function makeSinkLayouts(shape: ModelShape, p: QuoteParams, count: number, position?: "esquerda" | "direita"): SinkLayout[] {
  const corner = shape.startsWith("canto");
  const range = shape.startsWith("degrau") ? steppedRange(shape, p) : { start: 0, end: p.length };
  const length = (range.end - range.start) / 100, depth = p.depth / 100;
  const trough = p.sink === "corrida";
  const amount = trough || corner ? 1 : count;
  const slot = length * 0.82 / amount;
  const w = trough ? length * 0.82 : Math.min(0.48, length * (corner ? 0.32 : 0.48), slot * 0.76);
  const h = Math.min(0.34, depth * (corner ? 0.32 : trough ? 0.45 : 0.57));
  const cy = depth * (corner ? 0.28 : p.sink === "semi-encaixe" ? 0.58 : 0.52);
  return Array.from({ length: amount }, (_, index) => {
    const ratio = amount === 1
      ? corner ? 0.28 : shape === "U" ? 0.5 : position === "direita" ? 0.78 : position === "esquerda" ? 0.22 : 0.56
      : 0.09 + slot * (index + 0.5) / length;
    const cx = range.start / 100 + Math.max(w / 2 + 0.02, Math.min(length - w / 2 - 0.02, length * ratio));
    return { cx, cy, w, h, faucetZ: Math.max(0.04, cy - h / 2 - 0.06) };
  });
}

export function sinkLayouts(model: QuoteModel, p: QuoteParams): SinkLayout[] {
  const count = Math.max(1, Math.min(6, Math.floor(p.sinkCount ?? 1)));
  return makeSinkLayouts(model.shape, p, count, model.bathroom?.sinkPosition);
}

/** First basin, retained for existing kitchen geometry and saved-project compatibility. */
export function sinkLayout(shape: ModelShape, p: QuoteParams): SinkLayout {
  return makeSinkLayouts(shape, p, 1)[0]!;
}
/** Browser-safe basin outline in metres, also used by the gallery. */
export function basinContour(sink: SinkLayout, p: QuoteParams): [number, number][] {
  if (p.sinkShape === "retangular" || p.sink === "corrida") {
    const r = Math.min(sink.w, sink.h) * 0.12;
    return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx = 1, sz = 1], corner) => {
      const a0 = corner * Math.PI / 2;
      return Array.from({ length: 9 }, (_, i): [number, number] => {
        const a = a0 + i / 8 * Math.PI / 2;
        return [sink.cx + sx * (sink.w / 2 - r) + r * Math.cos(a), sink.cy + sz * (sink.h / 2 - r) + r * Math.sin(a)];
      });
    });
  }
  return Array.from({ length: 48 }, (_, i): [number, number] => {
    const a = i / 48 * Math.PI * 2;
    const organic = p.sinkShape === "organica" ? 1 + 0.08 * Math.sin(3 * a) : 1;
    return [sink.cx + Math.cos(a) * sink.w / 2 * organic, sink.cy + Math.sin(a) * sink.h / 2 * organic];
  });
}
