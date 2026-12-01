import gabriel from "@/assets/stone-preto-sao-gabriel.jpg.asset.json";
import ubatuba from "@/assets/stone-verde-ubatuba.jpg.asset.json";
import travertino from "@/assets/stone-travertino.jpg.asset.json";
import itaunas from "@/assets/stone-branco-itaunas.jpg.asset.json";

export const STONE_PHOTOS = [
  { id: "preto-sao-gabriel", name: "Preto São Gabriel", url: gabriel.url, source: "https://casoca.com.br/granito-preto-sao-gabriel.html" },
  { id: "verde-ubatuba", name: "Verde Ubatuba", url: ubatuba.url, source: "https://casoca.com.br/granito-verde-ubatuba.html" },
  { id: "travertino", name: "Travertino", url: travertino.url, source: "https://casoca.com.br/marmore-travertino.html" },
  { id: "branco-itaunas", name: "Branco Itaúnas", url: itaunas.url, source: "https://casoca.com.br/granito-branco-itaunas.html" },
] as const;

export const SURFACE_FINISHES = [
  { id: "polido", name: "Polido", roughness: 0.18 },
  { id: "escovado", name: "Escovado", roughness: 0.72 },
  { id: "levigado", name: "Levigado", roughness: 0.52 },
] as const;

export function stoneReference(name: string, explicit?: string | null) {
  if (explicit === "none") return undefined;
  if (explicit) return STONE_PHOTOS.find((p) => p.id === explicit);
  const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return STONE_PHOTOS.find((p) => normalized === p.id.replaceAll("-", " ") ||
    (p.id === "preto-sao-gabriel" && normalized === "preto sao gabriel escovado"));
}

export function stoneScale(widthCm: number, heightCm: number) {
  return { width: Math.max(1, widthCm) / 100, height: Math.max(1, heightCm) / 100 };
}

export function photoValidation(file: Pick<File, "type" | "size">) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Envie uma foto JPG, PNG ou WebP.";
  if (file.size > 10 * 1024 * 1024) return "A foto deve ter no máximo 10 MB.";
  return null;
}