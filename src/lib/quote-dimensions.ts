import type { ModelShape, QuoteParams } from "@/lib/quote-pricing";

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
export function quoteDimensions(shape: ModelShape, p: QuoteParams): QuoteDimension[] {
  const l = p.length / 100, d = p.depth / 100;
  const r = shape === "L" ? Math.max(d, p.returnLength / 100) : d;
  const t = p.thickness / 100;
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
  if (back > 0) dimensions.push({ id: "backsplash", cm: p.backsplash,
    start: [l, 0, 0], end: [l, back, 0], offset: [0.2, 0, -0.14] });
  if (p.skirt > 0) {
    // The first front vertex is also on the perimeter of triangular/rounded corners.
    const x = l;
    const z = shape.startsWith("canto") ? 0 : d;
    dimensions.push({ id: "skirt", cm: p.skirt, start: [x, -p.skirt / 100, z],
      end: [x, 0, z], offset: [0.24, 0, 0.2] });
  }
  return dimensions.filter((dimension) => dimension.cm > 0);
}

export function sinkLayout(shape: ModelShape, p: QuoteParams) {
  const corner = shape.startsWith("canto");
  const cx = (p.length / 100) * (corner ? 0.28 : 0.56);
  const cy = (p.depth / 100) * (corner ? 0.28 : 0.52);
  const w = Math.min(0.48, (p.length / 100) * (corner ? 0.32 : 0.48));
  const h = Math.min(0.34, (p.depth / 100) * (corner ? 0.32 : 0.57));
  return { cx, cy, w, h, faucetZ: Math.max(0.04, cy - h / 2 - 0.06) };
}