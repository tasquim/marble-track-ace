import type { Database } from "@/integrations/supabase/types";

export type ProductionStage = Database["public"]["Enums"]["production_stage"];
export type PublicJob = Database["public"]["Functions"]["list_public_production_jobs_with_material"]["Returns"][number];
export type Material = Database["public"]["Tables"]["materials"]["Row"];
export type ProductionJob = Database["public"]["Tables"]["production_jobs"]["Row"];

type StageOption = { value: ProductionStage; label: string; badge: string };

export const STAGES: Array<StageOption> = [
  { value: "aguardando", label: "Aguardando", badge: "border-stage-aguardando/40 bg-stage-aguardando/15 text-stage-aguardando" },
  { value: "corte", label: "Corte", badge: "border-stage-corte/50 bg-stage-corte/25 text-stage-corte-text" },
  { value: "acabamento", label: "Acabamento", badge: "border-stage-acabamento/45 bg-stage-acabamento/20 text-stage-acabamento-text" },
  { value: "instalacao", label: "Instalação", badge: "border-stage-instalacao/45 bg-stage-instalacao/20 text-stage-instalacao-text" },
  { value: "concluido", label: "Concluído", badge: "border-stage-concluido/40 bg-stage-concluido/15 text-stage-concluido" },
];

export const STAGE_LABELS: Record<string, string> = Object.fromEntries(
  STAGES.map((stage) => [stage.value, stage.label]),
);

export const STAGE_BADGE: Record<string, string> = Object.fromEntries(
  STAGES.map((stage) => [stage.value, stage.badge]),
);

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