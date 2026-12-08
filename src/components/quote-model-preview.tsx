import { useId } from "react";
import type { QuoteModel } from "@/lib/quote-pricing";
import { isAssemblyShape, sideSkirtSegments, stonePieces, topOutline } from "@/lib/quote-pieces";
import { sinkLayout } from "@/lib/quote-dimensions";
import { STONE_PHOTOS } from "@/lib/stone-library";

type Point = [number, number, number];
/** Lightweight isometric drawing of the same cut pieces, with a real stone photograph. */
export function QuoteModelPreview({ model }: { model: QuoteModel }) {
  const id = useId().replaceAll(":", "");
  const p = model.defaults;
  const faces: { points: Point[]; shade: string }[] = [];
  const box = (size: Point, center: Point) => {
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
        shade: "fill-quote-ink/25",
      },
      {
        points: [
          [x + w, y, z],
          [x + w, y, z + d],
          [x + w, y + h, z + d],
          [x + w, y + h, z],
        ],
        shade: "fill-quote-ink/40",
      },
      {
        points: [
          [x, y + h, z],
          [x + w, y + h, z],
          [x + w, y + h, z + d],
          [x, y + h, z + d],
        ],
        shade: "fill-transparent",
      },
    );
  };
  stonePieces(model.shape, p)
    .sort((a, b) => a.center[2] - b.center[2])
    .forEach((piece) => box(piece.size, piece.center));
  if (!isAssemblyShape(model.shape)) {
    const outline = topOutline(model.shape, p);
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
    if (p.backsplash > 0)
      box([p.length, p.backsplash, p.thickness], [p.length / 2, p.backsplash / 2, 0]);
    if (p.skirt > 0) box([p.length, p.skirt, p.thickness], [p.length / 2, -p.skirt / 2, p.depth]);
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
  const layout = sinkLayout(model.shape, p);
  const sink = Array.from({ length: 32 }, (_, i): Point => {
    const a = (i / 32) * Math.PI * 2;
    return [
      (layout.cx + (Math.cos(a) * layout.w) / 2) * 100,
      0.2,
      (layout.cy + (Math.sin(a) * layout.h) / 2) * 100,
    ];
  });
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
          <polygon points={face.points.map(draw).join(" ")} fill={`url(#stone-${id})`} />
          <polygon
            points={face.points.map(draw).join(" ")}
            className={`${face.shade} stroke-quote-ink/20`}
            strokeWidth="0.5"
          />
        </g>
      ))}
      {!isAssemblyShape(model.shape) && p.sink !== "none" && (
        <polygon
          points={sink.map(draw).join(" ")}
          className="fill-quote-ink/70 stroke-quote-metal"
          strokeWidth="2"
        />
      )}
      {!isAssemblyShape(model.shape) && p.sink !== "none" && model.category !== "cubas" && (
        <polyline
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
      )}
    </svg>
  );
}
