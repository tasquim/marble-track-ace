import type { ModelShape, QuoteParams, QuoteModel } from "@/lib/quote-pricing";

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

export function uReturnLengths(p: QuoteParams) {
  const min = p.depth + 10;
  return {
    left: Math.max(min, p.leftReturnLength ?? p.returnLength),
    right: Math.max(min, p.rightReturnLength ?? p.returnLength),
  };
}

export function steppedRange(shape: ModelShape, p: QuoteParams) {
  const step = Math.max(10, Math.min(p.length / 3, p.returnLength));
  return { start: shape === "degrau-duplo" ? step : 0, end: p.length - step, step };
}

export function topOutline(shape: ModelShape, p: QuoteParams, model?: QuoteModel): [number, number][] {
  if (model?.counter?.corner45 && (shape === "L" || shape === "U")) {
    const points = topOutline(shape, p);
    const cut = Math.min(10, p.depth / 5);
    return points.flatMap((point, index): [number, number][] => {
      if (index !== 2 && !(shape === "U" && index === 7)) return [point];
      const before = points[(index + points.length - 1) % points.length]!, after = points[(index + 1) % points.length]!;
      const towards = (other: [number, number]): [number, number] => {
        const ratio = Math.min(0.25, cut / Math.hypot(other[0] - point[0], other[1] - point[1]));
        return [point[0] + (other[0] - point[0]) * ratio, point[1] + (other[1] - point[1]) * ratio];
      };
      return [towards(before), towards(after)];
    });
  }
  const l = p.length, d = p.depth;
  if (shape === "degrau" || shape === "degrau-duplo") {
    const { start, end } = steppedRange(shape, p);
    return [[start, 0], [end, 0], [end, d], [start, d]];
  }
  if (shape === "U") {
    const arm = Math.min(d, l / 3), { left, right } = uReturnLengths(p);
    return [[0, 0], [l, 0], [l, right], [l - arm, right], [l - arm, d], [arm, d], [arm, left], [0, left]];
  }
  if (shape === "ponta-chanfrada") {
    const cut = Math.min(l / 4, d / 3);
    return [[0, 0], [l, 0], [l, d - cut], [l - cut, d], [0, d]];
  }
  if (shape === "ponta-redonda") {
    const radius = Math.min(d / 2, l / 3), cx = l - radius;
    return [[0, 0], [cx, 0], ...Array.from({ length: 33 }, (_, i): [number, number] => {
      const angle = -Math.PI / 2 + i / 32 * Math.PI;
      return [cx + radius * Math.cos(angle), d / 2 + radius * Math.sin(angle)];
    }), [0, d]];
  }
  if (shape === "cantos-redondos") {
    const r = Math.min(d / 2, l / 5);
    const arc = (cx: number, start: number) => Array.from({ length: 17 }, (_, i): [number, number] => {
      const angle = start + i / 16 * Math.PI / 2;
      return [cx + r * Math.cos(angle), d - r + r * Math.sin(angle)];
    });
    return [[0, 0], [l, 0], ...arc(l - r, 0), ...arc(r, Math.PI / 2)];
  }
  if (shape === "acoplada") return [[0, 0], [l, 0], [l, d * 0.4], [l + p.returnLength, d * 0.4], [l + p.returnLength, d], [0, d]];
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

export type EdgeRun = { start: [number, number]; end: [number, number] };
export const edgeLength = (edge: EdgeRun) => Math.hypot(edge.end[0] - edge.start[0], edge.end[1] - edge.start[1]);
export function outlineArea(points: [number, number][]) {
  return Math.abs(points.reduce((sum, point, i) => {
    const next = points[(i + 1) % points.length];
    return next ? sum + point[0] * next[1] - next[0] * point[1] : sum;
  }, 0)) / 2;
}
export function edgeRuns(shape: ModelShape, p: QuoteParams, model?: QuoteModel) {
  const points = topOutline(shape, p, model);
  const run = (a: number, b: number): EdgeRun[] => {
    const start = points[a], end = points[b];
    return start && end ? [{ start, end }] : [];
  };
  const chain = (start: number, end: number) => Array.from({ length: end - start }, (_, i) => run(start + i, start + i + 1)).flat();
  if (shape === "degrau" || shape === "degrau-duplo") return { front: run(2, 3), back: run(0, 1) };
  const back: EdgeRun[] = shape === "redonda" ? [] : [{ start: [0, 0], end: [p.length, 0] }];
  if (shape === "U") return { front: chain(2, points.length - 1), back };
  if (shape === "acoplada") return { front: run(4, 5), back };
  if (shape === "ponta-chanfrada") return { front: chain(2, 4), back };
  if (shape === "ponta-redonda" || shape === "cantos-redondos") return { front: chain(2, points.length - 1), back: run(0, 1) };
  if (shape === "L") return { front: chain(2, points.length - 1), back: [...back, { start: [0, 0], end: [0, Math.max(p.depth, p.returnLength)] } as EdgeRun] };
  if (shape === "redonda") return { front: points.flatMap((_, i) => run(i, (i + 1) % points.length)), back };
  if (shape.startsWith("canto")) return { front: chain(1, points.length - 1), back: [...back, { start: [0, 0], end: [0, p.depth] } as EdgeRun] };
  return { front: run(2, 3), back };
}

export function kitchenOperation(model: QuoteModel) {
  if (model.kitchen?.feature === "escorredor") return { code: "escorredor_usinado", name: "Escorredor usinado" };
  if (model.kitchen?.feature === "calha") return { code: "recorte_calha", name: "Recorte para calha úmida" };
  if (model.kitchen?.feature === "cooktop" || model.counter?.cooktop) return { code: "recorte_cooktop", name: "Recorte de cooktop" };
  return null;
}

/** Non-billable fitting positions in centimetres, shared by preview and scene. */
export function kitchenFittings(model: QuoteModel, p: QuoteParams) {
  const w = Math.min(35, p.length * 0.2), d = Math.min(30, p.depth * 0.48);
  if (model.kitchen?.feature === "escorredor") return { kind: "escorredor" as const, x: p.length * 0.82, z: p.depth * 0.54, w, d };
  if (model.kitchen?.feature === "calha") return { kind: "calha" as const, x: p.length * 0.82, z: p.depth * 0.53, w: Math.min(32, w), d: Math.min(16, d) };
  if (model.kitchen?.feature === "cooktop" || model.counter?.cooktop) return { kind: "cooktop" as const, x: p.length * 0.82, z: p.depth * 0.53, w: Math.min(48, p.length * 0.22), d: Math.min(42, p.depth * 0.7) };
  return null;
}

export type SideSkirtSegment = {
  id: "left" | "right";
  start: [number, number];
  end: [number, number];
};

/** Free side edges in centimetres; wall edges and existing closed sides are excluded. */
export function sideSkirtSegments(shape: ModelShape, p: QuoteParams): SideSkirtSegment[] {
  if (shape === "piano" || shape === "cascata") return [{ id: "left", start: [0, 0], end: [0, p.depth] }];
  if (shape === "piano-duplo") return [];
  if (shape === "cantos-redondos") {
    const r = Math.min(p.depth / 2, p.length / 5);
    return [
      { id: "left", start: [0, 0], end: [0, p.depth - r] },
      { id: "right", start: [p.length, 0], end: [p.length, p.depth - r] },
    ];
  }
  if (["prateleira", "degrau", "degrau-duplo"].includes(shape)) return [
    { id: "left", start: [0, 0], end: [0, p.depth] },
    { id: "right", start: [p.length, 0], end: [p.length, p.depth] },
  ];
  if (shape === "reta") return [
    { id: "left", start: [0, 0], end: [0, p.depth] },
    { id: "right", start: [p.length, 0], end: [p.length, p.depth] },
  ];
  if (shape === "L") return [
    { id: "left", start: [0, 0], end: [0, Math.max(p.depth, p.returnLength)] },
    { id: "right", start: [p.length, 0], end: [p.length, p.depth] },
  ];
  if (shape === "U") {
    const { left, right } = uReturnLengths(p);
    return [
      { id: "left", start: [0, 0], end: [0, left] },
      { id: "right", start: [p.length, 0], end: [p.length, right] },
    ];
  }
  if (shape === "ponta-chanfrada") return [
    { id: "left", start: [0, 0], end: [0, p.depth] },
    { id: "right", start: [p.length, 0], end: [p.length, p.depth - Math.min(p.length / 4, p.depth / 3)] },
  ];
  if (shape === "ponta-redonda" || shape === "acoplada") return [{ id: "left", start: [0, 0], end: [0, p.depth] }];
  return [];
}

export function sideSkirtLength(shape: ModelShape, p: QuoteParams): number {
  return sideSkirtSegments(shape, p).reduce((total, segment) =>
    total + Math.hypot(segment.end[0] - segment.start[0], segment.end[1] - segment.start[1]), 0);
}

/** Cut dimensions are the single source for assembly meshes and their billed stone area. */
export function stonePieces(shape: ModelShape, p: QuoteParams, model?: QuoteModel): StonePiece[] {
  const l = p.length, d = p.depth, t = p.thickness;
  const h = p.height ?? 80;
  const pieces: StonePiece[] = [];
  const add = (id: string, label: string, size: StonePiece["size"], center: StonePiece["center"], area: number) => {
    if (size.every((value) => value > 0)) pieces.push({ id, label, size, center, areaM2: area / 10000 });
  };
  if (model?.counter) {
    const config = model.counter, legHeight = Math.max(t, h - t);
    const leg = (id: string, x: number, z: number, depth: number) =>
      add(id, id.endsWith("left") ? "Pé lateral esquerdo" : "Pé lateral direito", [t, legHeight, depth], [x, -(h + t) / 2, z], legHeight * depth);
    if (config.supports) {
      if (shape === "U") {
        const arm = Math.min(d, l / 3), { left, right } = uReturnLengths(p);
        // End panels cross each independent return, not the whole exterior edge.
        add("counter-leg-right", "Pé lateral direito", [arm, legHeight, t], [l - arm / 2, -(h + t) / 2, right - t / 2], legHeight * arm);
        if (config.supports === "both") add("counter-leg-left", "Pé lateral esquerdo", [arm, legHeight, t], [arm / 2, -(h + t) / 2, left - t / 2], legHeight * arm);
      } else {
        leg("counter-leg-right", l - t / 2, d / 2, d);
        if (config.supports === "both") leg("counter-leg-left", t / 2, d / 2, d);
      }
    }
    if (config.cladding) {
      add("counter-clad-main", "Revestimento frontal da mureta", [l, legHeight, t], [l / 2, -(h + t) / 2, d - 8], l * legHeight);
      if (config.cladding === "both") add("counter-clad-back", "Revestimento posterior da mureta", [l, legHeight, t], [l / 2, -(h + t) / 2, d - 18], l * legHeight);
      if (shape === "L" || shape === "U") {
        const lengths = shape === "U" ? uReturnLengths(p) : { left: Math.max(d, p.returnLength), right: d };
        for (const [side, length, x] of [["left", lengths.left, d - 8], ["right", lengths.right, l - d + 8]] as const) {
          const run = length - d;
          add(`counter-clad-${side}`, `Revestimento do retorno ${side === "left" ? "esquerdo" : "direito"}`, [t, legHeight, run], [x, -(h + t) / 2, d + run / 2], run * legHeight);
          if (config.cladding === "both") add(`counter-clad-${side}-back`, "Revestimento do lado oposto do retorno", [t, legHeight, run], [x + (side === "left" ? -10 : 10), -(h + t) / 2, d + run / 2], run * legHeight);
        }
      }
    }
    if (config.twoLevels) {
      const shelfDepth = Math.min(25, d * 0.35);
      add("counter-upper", "Tampo do balcão alto", [l, t, shelfDepth], [l / 2, p.backsplash + t / 2, -shelfDepth / 2], l * shelfDepth);
      if (shape === "L") {
        const run = Math.max(0, p.returnLength);
        add("counter-upper-return", "Retorno do balcão alto", [shelfDepth, t, run], [-shelfDepth / 2, p.backsplash + t / 2, run / 2], shelfDepth * run);
      }
    }
  }
  if (["piano", "piano-duplo", "cascata", "acoplada"].includes(shape)) {
    const sideDepth = shape === "acoplada" ? d * 0.6 : d;
    const x = l + (shape === "acoplada" ? p.returnLength : 0) - t / 2;
    add("piano-leg", shape === "cascata" ? "Cascata lateral" : "Pé de piano", [t, Math.max(t, h - t), sideDepth], [x, -(h + t) / 2, shape === "acoplada" ? d * 0.7 : d / 2], Math.max(t, h - t) * sideDepth);
    if (shape === "piano-duplo") add("piano-leg-left", "Pé de piano esquerdo", [t, Math.max(t, h - t), d], [t / 2, -(h + t) / 2, d / 2], Math.max(t, h - t) * d);
  }
  if (shape === "prateleira") {
    const drop = Math.max(t + 1, h);
    add("lower-shelf", "Prateleira inferior", [l, t, d], [l / 2, -drop - t / 2, d / 2], l * d);
  }
  if (shape === "degrau" || shape === "degrau-duplo") {
    const stepLength = steppedRange(shape, p).step;
    const drop = Math.max(t + 1, h);
    add("lower-right", "Nível inferior direito", [stepLength, t, d], [l - stepLength / 2, -drop - t / 2, d / 2], stepLength * d);
    if (shape === "degrau-duplo") add("lower-left", "Nível inferior esquerdo", [stepLength, t, d], [stepLength / 2, -drop - t / 2, d / 2], stepLength * d);
  }
  if (shape === "gabinete") {
    const innerL = Math.max(t, l - 2 * t), innerH = Math.max(t, h - 2 * t);
    add("cabinet-left", "Lateral esquerda do gabinete", [t, h - t, d], [t / 2, -(h + t) / 2, d / 2], (h - t) * d);
    add("cabinet-right", "Lateral direita do gabinete", [t, h - t, d], [l - t / 2, -(h + t) / 2, d / 2], (h - t) * d);
    add("cabinet-base", "Base do gabinete", [innerL, t, d], [l / 2, -h + t / 2, d / 2], innerL * d);
    add("cabinet-back", "Fundo do gabinete", [innerL, innerH, t], [l / 2, -h / 2, t / 2], innerL * innerH);
  }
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