import type { Database } from "@/integrations/supabase/types";

export type ProductionStage = Database["public"]["Enums"]["production_stage"];
export type PublicJob = Database["public"]["Functions"]["list_public_production_jobs_with_material"]["Returns"][number];
export type Material = Database["public"]["Tables"]["materials"]["Row"];
export type ProductionJob = Database["public"]["Tables"]["production_jobs"]["Row"];

export const STAGES: Array<{ value: ProductionStage; label: string }> = [
  { value: "aguardando", label: "Aguardando" },
  { value: "medicao", label: "Medição" },
  { value: "corte", label: "Corte" },
  { value: "acabamento", label: "Acabamento" },
  { value: "instalacao", label: "Instalação" },
  { value: "concluido", label: "Concluído" },
];

export const STAGE_LABELS = Object.fromEntries(
  STAGES.map((stage) => [stage.value, stage.label]),
) as Record<ProductionStage, string>;

export const STAGE_BADGE: Record<ProductionStage, string> = {
  aguardando: "border-stage-aguardando/40 bg-stage-aguardando/15 text-stage-aguardando",
  medicao: "border-stage-medicao/40 bg-stage-medicao/15 text-stage-medicao",
  corte: "border-stage-corte/40 bg-stage-corte/15 text-stage-corte",
  acabamento: "border-stage-acabamento/40 bg-stage-acabamento/15 text-stage-acabamento",
  instalacao: "border-stage-instalacao/40 bg-stage-instalacao/15 text-stage-instalacao",
  concluido: "border-stage-concluido/40 bg-stage-concluido/15 text-stage-concluido",
};

export function dateFromIso(value: string) {
  return new Date(`${value}T12:00:00`);
}

export function isoDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isOverdue(job: Pick<PublicJob, "due_date" | "stage">) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return job.stage !== "concluido" && dateFromIso(job.due_date) < today;
}