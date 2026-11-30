import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const STONE_TEXTURE_OPTIONS = [
  { value: "granito", label: "Granito · granulado natural" },
  { value: "marmore", label: "Mármore · veios suaves" },
  { value: "quartzo", label: "Quartzo · grãos finos" },
  { value: "liso", label: "Superfície lisa · pouca variação" },
] as const;

export type StoneTextureKind = (typeof STONE_TEXTURE_OPTIONS)[number]["value"];

export function normalizeStoneTexture(value?: string | null): StoneTextureKind {
  return STONE_TEXTURE_OPTIONS.some((option) => option.value === value)
    ? (value as StoneTextureKind)
    : "granito";
}

export function stoneTextureLabel(value?: string | null): string {
  const normalized = normalizeStoneTexture(value);
  return STONE_TEXTURE_OPTIONS.find((option) => option.value === normalized)?.label ?? "Granito · granulado natural";
}

function seededRandom(seedText: string) {
  let seed = 2166136261;
  for (let index = 0; index < seedText.length; index += 1) {
    seed ^= seedText.charCodeAt(index);
    seed = Math.imul(seed, 16777619);
  }
  return () => {
    seed += 0x6d2b79f5;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function drawClouds(context: CanvasRenderingContext2D, random: () => number, amount: number) {
  for (let index = 0; index < amount; index += 1) {
    const x = random() * 512;
    const y = random() * 512;
    const radius = 18 + random() * 100;
    const light = random() > 0.48;
    const alpha = 0.025 + random() * 0.055;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, light ? `rgba(255,255,255,${alpha})` : `rgba(35,35,35,${alpha})`);
    gradient.addColorStop(1, "rgba(120,120,120,0)");
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

function drawGranules(context: CanvasRenderingContext2D, random: () => number, amount: number, fine: boolean) {
  for (let index = 0; index < amount; index += 1) {
    const x = random() * 512;
    const y = random() * 512;
    const radius = fine ? 0.35 + random() * 1.35 : 0.55 + random() * 2.5;
    const alpha = fine ? 0.07 + random() * 0.2 : 0.12 + random() * 0.34;
    const light = random() > 0.54;
    context.fillStyle = light ? `rgba(255,255,255,${alpha})` : `rgba(25,25,25,${alpha})`;
    context.beginPath();
    context.ellipse(x, y, radius * (0.7 + random() * 0.8), radius, random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
}

function drawMarbleVeins(context: CanvasRenderingContext2D, random: () => number) {
  for (let index = 0; index < 9; index += 1) {
    const startX = random() * 640 - 64;
    const drift = (random() - 0.5) * 190;
    const endX = startX + drift;
    const bend = (random() - 0.5) * 150;
    const light = random() > 0.35;
    context.beginPath();
    context.moveTo(startX, -24);
    context.bezierCurveTo(startX + bend, 150, endX - bend, 350, endX, 540);
    context.strokeStyle = light ? "rgba(255,255,255,0.30)" : "rgba(35,35,35,0.22)";
    context.lineWidth = 2 + random() * 5;
    context.stroke();

    context.beginPath();
    context.moveTo(startX + 5, -24);
    context.bezierCurveTo(startX + bend + 7, 150, endX - bend + 4, 350, endX + 3, 540);
    context.strokeStyle = light ? "rgba(255,255,255,0.14)" : "rgba(30,30,30,0.10)";
    context.lineWidth = 0.6 + random() * 1.2;
    context.stroke();
  }
}

/**
 * Creates a neutral grayscale pattern so the selected catalog color can tint
 * the same pattern consistently on the top, frontons and skirts.
 */
export function createStoneTexture(
  kindValue: string | null | undefined,
  seed = "marble-track-stone",
): CanvasTexture | null {
  if (typeof document === "undefined") return null;

  const kind = normalizeStoneTexture(kindValue);
  const random = seededRandom(`${seed}:${kind}`);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.fillStyle = "#bdbdbd";
  context.fillRect(0, 0, 512, 512);
  drawClouds(context, random, kind === "liso" ? 35 : 85);

  if (kind === "marmore") {
    drawMarbleVeins(context, random);
    drawGranules(context, random, 900, true);
  } else if (kind === "granito") {
    drawGranules(context, random, 5200, false);
  } else if (kind === "quartzo") {
    drawGranules(context, random, 3600, true);
  } else {
    drawGranules(context, random, 450, true);
  }

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
