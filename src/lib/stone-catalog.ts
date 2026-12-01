import type { Database } from "@/integrations/supabase/types";

export type QuoteStoneMaterial = Database["public"]["Tables"]["quote_stone_materials"]["Row"];

export const STONE_TYPE_OPTIONS = [
  { value: "granito", label: "Granito" },
  { value: "marmore", label: "Mármore" },
  { value: "quartzo", label: "Quartzo" },
] as const;

export type StoneType = (typeof STONE_TYPE_OPTIONS)[number]["value"];

export function normalizeStoneType(value?: string | null): StoneType {
  return STONE_TYPE_OPTIONS.some((option) => option.value === value)
    ? (value as StoneType)
    : "granito";
}

export function stoneTypeLabel(value?: string | null): string {
  const normalized = normalizeStoneType(value);
  return STONE_TYPE_OPTIONS.find((option) => option.value === normalized)?.label ?? "Granito";
}

export function stonePhotoCredit(source?: string | null): string {
  if (!source) return "Foto cadastrada pela marmoraria";
  if (source.includes("ingamarmarmores.com.br")) return "Imagem de referência · Ingamar Mármores";
  if (source.includes("dprrevestimentos.com.br")) return "Imagem de referência · DPR Revestimentos / fornecedores";
  if (source.includes("marmorariasaojose.com.br")) return "Imagem de referência · Marmoraria São José";
  if (/^https?:\/\//i.test(source)) return "Imagem de referência externa";
  return source;
}
