import type { ModelShape, QuoteParams } from "@/lib/quote-pricing";

export type StonePiece = {
  id: string;
  label: string;
  size: [number, number, number]; // centimetres, XYZ
  center: [number, number, number];
  areaM2: number;
};

export function isAssemblyShape(shape: ModelShape) {
  return ["vertical", "nicho", "escada", "mesa", "churrasqueira"].includes(shape);
}

export function topOutline(shape: ModelShape, p: QuoteParams): [number, number][] {
  const l = p.length, d = p.depth;
  if (shape === "canto-reto") return [[0, 0], [l, 0], [0, d]];
  if (shape === "canto-redondo") return [[0, 0], ...Array.from({ length: 41 }, (_, i): [number, number] => {
    const a = i / 40 * Math.PI / 2;
    return [l * Math.cos(a), d * Math.sin(a)];
  })];
  if (shape === "redonda") return Array.from({ length: 64 }, (_, i): [number, number] => {
    const a = i / 64 * Math.PI * 2;
    return [l / 2 + l / 2 * Math.cos(a), d / 2 + d / 2 * Math.sin(a)];
  });
  if (shape === "L") return [[0, 0], [l, 0], [l, d], [d, d], [d, Math.max(d, p.returnLength)], [0, Math.max(d, p.returnLength)]];
  return [[0, 0], [l, 0], [l, d], [0, d]];
}

export type SideSkirtSegment = {
  id: "left" | "right";
  start: [number, number];
  end: [number, number];
};

/** Free side edges in centimetres; wall edges and existing closed sides are excluded. */
export function sideSkirtSegments(shape: ModelShape, p: QuoteParams): SideSkirtSegment[] {
  if (shape === "reta") return [
    { id: "left", start: [0, 0], end: [0, p.depth] },
    { id: "right", start: [p.length, 0], end: [p.length, p.depth] },
  ];
  if (shape === "L") return [
    { id: "left", start: [0, 0], end: [0, Math.max(p.depth, p.returnLength)] },
    { id: "right", start: [p.length, 0], end: [p.length, p.depth] },
  ];
  return [];
}

export function sideSkirtLength(shape: ModelShape, p: QuoteParams): number {
  return sideSkirtSegments(shape, p).reduce((total, segment) =>
    total + Math.hypot(segment.end[0] - segment.start[0], segment.end[1] - segment.start[1]), 0);
}

/** Cut dimensions are the single source for assembly meshes and their billed stone area. */
export function stonePieces(shape: ModelShape, p: QuoteParams): StonePiece[] {
  const l = p.length, d = p.depth, t = p.thickness;
  const h = p.height ?? 80;
  const pieces: StonePiece[] = [];
  const add = (id: string, label: string, size: StonePiece["size"], center: StonePiece["center"], area: number) => {
    if (size.every((value) => value > 0)) pieces.push({ id, label, size, center, areaM2: area / 10000 });
  };
  if (shape === "vertical") add("panel", "Faixa vertical", [l, d, t], [l / 2, d / 2, t / 2], l * d);
  if (shape === "nicho") {
    const innerL = Math.max(t, l - 2 * t), innerH = Math.max(t, h - 2 * t);
    add("back", "Fundo do nicho", [innerL, innerH, t], [l / 2, h / 2, t / 2], innerL * innerH);
    add("left", "Lateral esquerda", [t, h, d], [t / 2, h / 2, d / 2], h * d);
    add("right", "Lateral direita", [t, h, d], [l - t / 2, h / 2, d / 2], h * d);
    add("bottom", "Base do nicho", [innerL, t, d], [l / 2, t / 2, d / 2], innerL * d);
    add("top", "Topo do nicho", [innerL, t, d], [l / 2, h - t / 2, d / 2], innerL * d);
    if (p.shelf) add("shelf", "Prateleira", [innerL, t, d], [l / 2, h / 2, d / 2], innerL * d);
  }
  if (shape === "escada") {
    const steps = Math.max(1, Math.min(20, Math.floor(p.steps ?? 4)));
    for (let i = 0; i < steps; i++) {
      const y = (steps - i) * h;
      add(`tread-${i}`, `Piso do degrau ${i + 1}`, [l, t, d], [l / 2, y - t / 2, (i + 0.5) * d], l * d);
      if (p.risers !== false) add(`riser-${i}`, `Espelho do degrau ${i + 1}`, [l, h - t, t], [l / 2, y - (h + t) / 2, (i + 1) * d - t / 2], l * (h - t));
    }
  }
  if (shape === "mesa") {
    add("top", "Tampo", [l, t, d], [l / 2, -t / 2, d / 2], l * d);
    for (const [id, x] of [["left", t / 2], ["right", l - t / 2]] as const)
      add(id, "Lateral de sustentação", [t, h - t, d], [x, -(h + t) / 2, d / 2], (h - t) * d);
  }
  if (shape === "churrasqueira") {
    for (const [id, x] of [["left", t / 2], ["right", l - t / 2]] as const)
      add(id, "Lateral do revestimento", [t, h, d], [x, h / 2, d / 2], h * d);
    const innerL = Math.max(t, l - 2 * t);
    add("top", "Verga superior", [innerL, t, d], [l / 2, h - t / 2, d / 2], innerL * d);
    add("base", "Base do revestimento", [innerL, t, d], [l / 2, t / 2, d / 2], innerL * d);
  }
  // These pieces complement the existing countertop and front skirt, without billing it twice.
  if (shape === "caixa" || shape === "torre") {
    const sideH = shape === "torre" ? Math.max(t, h - t) : p.skirt;
    const sideD = Math.max(t, d - t);
    for (const [id, x] of [["left", t / 2], ["right", l - t / 2]] as const)
      add(id, "Lateral do lavatório", [t, sideH, sideD], [x, -t - sideH / 2, sideD / 2], sideH * sideD);
  }
  return pieces;
}

export function assemblyMiterLength(shape: ModelShape, p: QuoteParams) {
  if (shape === "vertical") return 0;
  if (shape === "escada") return p.risers === false ? 0 : p.length * Math.max(1, Math.min(20, Math.floor(p.steps ?? 4))) / 100;
  if (shape === "mesa") return 2 * p.depth / 100;
  if (shape === "nicho" || shape === "churrasqueira") return 2 * (p.length + (p.height ?? 80)) / 100;
  return 0;
}