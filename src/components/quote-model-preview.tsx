import { useId } from "react";
import type { QuoteModel } from "@/lib/quote-pricing";
import { isAssemblyShape, sideSkirtSegments, stonePieces, topOutline, edgeRuns, kitchenFittings } from "@/lib/quote-pieces";
import { kitchenEnvironment } from "@/lib/quote-kitchen";
import { bathroomEnvironment } from "@/lib/quote-bathroom";
import { sinkLayouts, basinContour } from "@/lib/quote-dimensions";
import { STONE_PHOTOS } from "@/lib/stone-library";

type Point = [number, number, number];
/** Lightweight isometric drawing of the same cut pieces, with a real stone photograph. */
export function QuoteModelPreview({ model }: { model: QuoteModel }) {
  const id = useId().replaceAll(":", "");
  const p = model.defaults;
  const faces: { points: Point[]; shade: string; illustration?: boolean }[] = [];
  const box = (size: Point, center: Point, illustration = false) => {
    const [w, h, d] = size;
    const [cx, cy, cz] = center;
    const x = cx - w / 2,
      y = cy - h / 2,
      z = cz - d / 2;
    faces.push(
      {
        points: [
          [x, y, z + d],
          [x + w, y, z + d],
          [x + w, y + h, z + d],
          [x, y + h, z + d],
        ],
        shade: "fill-quote-ink/25", illustration,
      },
      {
        points: [
          [x + w, y, z],
          [x + w, y, z + d],
          [x + w, y + h, z + d],
          [x + w, y + h, z],
        ],
        shade: "fill-quote-ink/40", illustration,
      },
      {
        points: [
          [x, y + h, z],
          [x + w, y + h, z],
          [x + w, y + h, z + d],
          [x, y + h, z + d],
        ],
        shade: "fill-transparent", illustration,
      },
    );
  };
  [...kitchenEnvironment(model, p), ...bathroomEnvironment(model, p)].forEach((piece) => box(piece.size, piece.center, true));
  stonePieces(model.shape, p, model)
    .sort((a, b) => a.center[2] - b.center[2])
    .forEach((piece) => box(piece.size, piece.center));
  if (!isAssemblyShape(model.shape)) {
    const outline = topOutline(model.shape, p, model);
    outline.forEach(([x, z], i) => {
      const next = outline[(i + 1) % outline.length];
      if (next)
        faces.push({
          points: [
            [x, 0, z],
            [next[0], 0, next[1]],
            [next[0], -p.thickness, next[1]],
            [x, -p.thickness, z],
          ],
          shade: "fill-quote-ink/30",
        });
    });
    faces.push({ points: outline.map(([x, z]): Point => [x, 0, z]), shade: "fill-transparent" });
    const runs = edgeRuns(model.shape, p, model);
    const panel = (start: [number, number], end: [number, number], height: number) => {
      faces.push({ points: [[start[0], 0, start[1]], [end[0], 0, end[1]], [end[0], height, end[1]], [start[0], height, start[1]]], shade: "fill-quote-ink/25" });
    };
    if (p.backsplash > 0) runs.back.forEach(({ start, end }) => panel(start, end, p.backsplash));
    if (p.skirt > 0) runs.front.forEach(({ start, end }) => panel(start, end, -p.skirt));
    if (p.sideSkirt > 0) sideSkirtSegments(model.shape, p).forEach((segment) => {
      const [x, z] = segment.start, [nextX, nextZ] = segment.end;
      faces.push({ points: [[x, 0, z], [nextX, 0, nextZ], [nextX, -p.sideSkirt, nextZ], [x, -p.sideSkirt, z]], shade: "fill-quote-ink/35" });
    });
  }
  const project = ([x, y, z]: Point): [number, number] => [
    x * 0.86 - z * 0.5,
    x * 0.28 + z * 0.5 - y * 0.9,
  ];
  const all = faces.flatMap((f) => f.points.map(project));
  const xs = all.map(([x]) => x),
    ys = all.map(([, y]) => y);
  const minX = Math.min(...xs),
    minY = Math.min(...ys),
    maxX = Math.max(...xs),
    maxY = Math.max(...ys);
  const scale = Math.min(250 / (maxX - minX || 1), 125 / (maxY - minY || 1));
  const draw = (point: Point) => {
    const [x, y] = project(point);
    return `${(x - (minX + maxX) / 2) * scale + 160},${(y - (minY + maxY) / 2) * scale + 95}`;
  };
  const layouts = sinkLayouts(model, p);
  const fitting = kitchenFittings(model, p);
  return (
    <svg
      viewBox="0 0 320 190"
      role="img"
      aria-label={model.name}
      className="!h-full !w-full bg-quote-stage"
    >
      <defs>
        <pattern id={`stone-${id}`} width="96" height="96" patternUnits="userSpaceOnUse">
          <image
            href={STONE_PHOTOS[3].url}
            width="96"
            height="96"
            preserveAspectRatio="xMidYMid slice"
          />
        </pattern>
      </defs>
      {faces.map((face, i) => (
        <g key={i}>
          <polygon points={face.points.map(draw).join(" ")} fill={face.illustration ? "var(--scene-ceramic)" : `url(#stone-${id})`} />
          <polygon
            points={face.points.map(draw).join(" ")}
            className={`${face.shade} stroke-quote-ink/20`}
            strokeWidth="0.5"
          />
        </g>
      ))}
      {fitting && fitting.kind === "escorredor" && Array.from({ length: 7 }, (_, i) => <polyline key={i} points={[[fitting.x - fitting.w / 2 + fitting.w * (i + 1) / 8, 0.3, fitting.z - fitting.d / 2], [fitting.x - fitting.w / 2 + fitting.w * (i + 1) / 8, 0.3, fitting.z + fitting.d / 2]].map((point) => draw(point as Point)).join(" ")} className="stroke-quote-ink/70" strokeWidth="1.5" />)}
      {fitting && fitting.kind !== "escorredor" && <polygon points={[[fitting.x - fitting.w / 2, 0.4, fitting.z - fitting.d / 2], [fitting.x + fitting.w / 2, 0.4, fitting.z - fitting.d / 2], [fitting.x + fitting.w / 2, 0.4, fitting.z + fitting.d / 2], [fitting.x - fitting.w / 2, 0.4, fitting.z + fitting.d / 2]].map((point) => draw(point as Point)).join(" ")} className="fill-quote-ink/80 stroke-quote-metal" />}
      {fitting?.kind === "cooktop" && [-1, 1].flatMap((x) => [-1, 1].map((z) => <polygon key={`${x}-${z}`} points={Array.from({ length: 24 }, (_, i): Point => [fitting.x + x * fitting.w / 4 + 5.5 * Math.cos(i / 24 * Math.PI * 2), 0.7, fitting.z + z * fitting.d / 4 + 5.5 * Math.sin(i / 24 * Math.PI * 2)]).map(draw).join(" ")} className="fill-none stroke-quote-metal" strokeWidth="1.5" />))}
      {model.kitchen?.feature === "lavadora" && <polygon points={Array.from({ length: 32 }, (_, i): Point => [p.length - Math.min(60, p.length * 0.3) / 2 - 3 + 18 * Math.cos(i / 32 * Math.PI * 2), -(p.height ?? 85) / 2 + 18 * Math.sin(i / 32 * Math.PI * 2), p.depth - 2]).map(draw).join(" ")} className="fill-quote-ink/70 stroke-quote-metal" strokeWidth="3" />}
      {!isAssemblyShape(model.shape) && p.sink !== "none" && layouts.map((layout, index) => (
        <polygon key={`basin-${index}`}
          points={basinContour(layout, p).map(([x, z]): Point => [x * 100, p.sink === "apoio" ? 8 : 0.2, z * 100]).map(draw).join(" ")}
          fill={p.sink === "sobrepor" ? "var(--scene-stainless)" : ["apoio", "embutir", "semi-encaixe"].includes(p.sink) ? "var(--scene-ceramic)" : `url(#stone-${id})`}
          stroke="var(--scene-metal)"
          strokeWidth="2"
        />
      ))}
      {!isAssemblyShape(model.shape) && p.sink !== "none" && model.category !== "cubas" && layouts.map((layout, index) => (
        <polyline key={`tap-${index}`}
          points={[
            [layout.cx * 100, 0, layout.faucetZ * 100],
            [layout.cx * 100, 24, layout.faucetZ * 100],
            [layout.cx * 100, 28, layout.faucetZ * 100 + 10],
            [layout.cx * 100, 22, layout.faucetZ * 100 + 14],
          ]
            .map((point) => draw(point as Point))
            .join(" ")}
          className="fill-none stroke-quote-metal"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
