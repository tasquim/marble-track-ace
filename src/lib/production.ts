import type { Database } from "@/integrations/supabase/types";
import { differenceInCalendarDays, startOfDay } from "date-fns";

export type ProductionStage = Database["public"]["Enums"]["production_stage"];
export type PublicJob =
  Database["public"]["Functions"]["list_public_production_jobs_with_material"]["Returns"][number];
/** Measurement jobs come from their own public query: address and phone are included for the team. */
export type MeasurementJob =
  Database["public"]["Functions"]["list_public_measurement_jobs"]["Returns"][number];
export type Material = Database["public"]["Tables"]["materials"]["Row"];
export type ProductionJob = Database["public"]["Tables"]["production_jobs"]["Row"];

/** Fields shared by both agenda variants (obras and medições). */
export type AgendaJob = Pick<
  PublicJob,
  | "id"
  | "client_name"
  | "work_order"
  | "description"
  | "start_date"
  | "due_date"
  | "stage"
  | "photo_url"
  | "photo_back_url"
  | "photo_summary"
>;

/** Obras carry a material; measurements deliberately do not. */
export function materialNameOf(job: PublicJob | MeasurementJob): string | null {
  return "material_name" in job ? job.material_name : null;
}

export type MeasurementStatus = "atrasada" | "agendada" | "marcada";

/** Measurements ignore production stages: only done (marcada) vs date passed (atrasada) vs upcoming. */
export function measurementStatus(
  job: Pick<AgendaJob, "due_date" | "stage">,
): MeasurementStatus {
  if (job.stage === "concluido") return "marcada";
  return differenceInCalendarDays(startOfDay(new Date()), dateFromIso(job.due_date)) > 0
    ? "atrasada"
    : "agendada";
}

export const MEASUREMENT_STATUS_BADGE: Record<MeasurementStatus, string> = {
  atrasada: "border-destructive/50 bg-destructive/15 text-destructive",
  agendada: "border-stage-instalacao/45 bg-stage-instalacao/20 text-stage-instalacao-text",
  marcada: "border-stage-concluido/40 bg-stage-concluido/15 text-stage-concluido-text",
};

export const MEASUREMENT_STATUS_LABELS: Record<MeasurementStatus, string> = {
  atrasada: "Atrasada",
  agendada: "Agendada",
  marcada: "Realizada",
};

type StageOption = { value: ProductionStage; label: string; badge: string; onDark: string };

export const STAGES: Array<StageOption> = [
  {
    value: "aguardando",
    label: "Aguardando",
    badge: "border-stage-aguardando/40 bg-stage-aguardando/15 text-stage-aguardando-text",
    onDark: "text-stage-aguardando-on-dark",
  },
  {
    value: "corte",
    label: "Corte",
    badge: "border-stage-corte/50 bg-stage-corte/25 text-stage-corte-text",
    onDark: "text-stage-corte-on-dark",
  },
  {
    value: "acabamento",
    label: "Acabamento",
    badge: "border-stage-acabamento/45 bg-stage-acabamento/20 text-stage-acabamento-text",
    onDark: "text-stage-acabamento-on-dark",
  },
  {
    value: "instalacao",
    label: "Instalação",
    badge: "border-stage-instalacao/45 bg-stage-instalacao/20 text-stage-instalacao-text",
    onDark: "text-stage-instalacao-on-dark",
  },
  {
    value: "concluido",
    label: "Concluído",
    badge: "border-stage-concluido/40 bg-stage-concluido/15 text-stage-concluido-text",
    onDark: "text-stage-concluido-on-dark",
  },
];

export const STAGE_LABELS: Record<string, string> = Object.fromEntries(
  STAGES.map((stage) => [stage.value, stage.label]),
);

/** Counts the selected agenda period before search and sector filters are applied. */
export function stageCounts(jobs: ReadonlyArray<Pick<AgendaJob, "stage">>) {
  return STAGES.map((stage) => ({
    ...stage,
    count: jobs.filter((job) => job.stage === stage.value).length,
  }));
}

export const STAGE_BADGE: Record<string, string> = Object.fromEntries(
  STAGES.map((stage) => [stage.value, stage.badge]),
);

/** Shared pill style for stage labels everywhere in the agenda. */
export const STAGE_CHIP =
  "inline-flex max-w-full shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-bold";

/** Text color for each stage on the solid black alert strip. */
export const STAGE_ON_DARK: Record<string, string> = Object.fromEntries(
  STAGES.map((stage) => [stage.value, stage.onDark]),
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

/** Stages that stop counting as late: finished, or already on site being installed. */
const NOT_LATE_STAGES: ProductionStage[] = ["concluido", "instalacao"];

export function isOverdue(job: Pick<PublicJob, "due_date" | "stage">) {
  return overdueDays(job) > 0;
}

export function overdueDays(job: Pick<PublicJob, "due_date" | "stage">) {
  if (NOT_LATE_STAGES.includes(job.stage)) return 0;
  return Math.max(0, differenceInCalendarDays(startOfDay(new Date()), dateFromIso(job.due_date)));
}

/** Work the shop has not finished yet — keeps old jobs reachable in the agenda. */
export function isStillOpen(job: Pick<PublicJob, "stage">) {
  return job.stage !== "concluido";
}

/** Human time spent between two moments, e.g. "3h40" or "1 dia e 2h". */
export function formatDuration(startIso: string, endIso: string) {
  const minutes = Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) {
    const d = `${days} ${days === 1 ? "dia" : "dias"}`;
    return hours ? `${d} e ${hours}h` : d;
  }
  if (hours > 0) return mins ? `${hours}h${String(mins).padStart(2, "0")}` : `${hours}h`;
  return `${mins}min`;
}

export type StageTimestampsJob = Partial<
  Pick<
    PublicJob,
    | "corte_started_at"
    | "corte_finished_at"
    | "acabamento_started_at"
    | "acabamento_finished_at"
    | "instalacao_started_at"
    | "instalacao_finished_at"
  >
>;

/** Team rows for the public agenda: who works on each production stage. */
export type StageWorkersJob = Partial<
  Pick<PublicJob, "cutting_workers" | "finishing_workers" | "installation_workers">
>;

export type StageWorkerRow = {
  stage: ProductionStage;
  label: string;
  workers: string;
};

export function stageWorkerRows(job: StageWorkersJob): StageWorkerRow[] {
  const rows = [
    { stage: "corte" as ProductionStage, label: "Corte", workers: (job.cutting_workers ?? "").trim() },
    { stage: "acabamento" as ProductionStage, label: "Acabamento", workers: (job.finishing_workers ?? "").trim() },
    { stage: "instalacao" as ProductionStage, label: "Instalação", workers: (job.installation_workers ?? "").trim() },
  ];
  return rows.filter((row) => row.workers.length > 0);
}

export type StageTimeRow = {
  label: string;
  startedAt: string | null;
  finishedAt: string | null;
  /** Time spent between start and finish; null while the stage is still running. */
  duration: string | null;
};

/** Stage timing rows for the OS viewer: finished stages carry a duration, running ones don't. */
export function stageTimeRows(job: StageTimestampsJob): StageTimeRow[] {
  const rows: Omit<StageTimeRow, "duration">[] = [
    { label: "Corte", startedAt: job.corte_started_at ?? null, finishedAt: job.corte_finished_at ?? null },
    { label: "Acabamento", startedAt: job.acabamento_started_at ?? null, finishedAt: job.acabamento_finished_at ?? null },
    { label: "Instalação", startedAt: job.instalacao_started_at ?? null, finishedAt: job.instalacao_finished_at ?? null },
  ];
  return rows
    .filter((row) => row.startedAt || row.finishedAt)
    .map((row) => ({
      ...row,
      duration: row.startedAt && row.finishedAt ? formatDuration(row.startedAt, row.finishedAt) : null,
    }));
}
