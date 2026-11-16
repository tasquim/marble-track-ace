import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { isoDate, STAGE_LABELS, type PublicJob } from "@/lib/production";

export type SummaryKind = "obra" | "rapido";
export type SummaryPeriod = "diario" | "semanal" | "mensal";
const LABELS: Record<SummaryKind, string> = {
  obra: "Obras",
  rapido: "Serviços rápidos",
};

/** Use only the approved public fields; never serialize full records into WhatsApp. */
export function dailySummary(jobs: PublicJob[], kind: SummaryKind, today: Date) {
  return productionSummary(jobs, kind, today, "diario");
}

/** Calendar periods use scheduled delivery, independently of agenda filters. */
export function productionSummary(jobs: PublicJob[], kind: SummaryKind, reference: Date, period: SummaryPeriod) {
  const start = period === "semanal" ? startOfWeek(reference, { weekStartsOn: 1 })
    : period === "mensal" ? startOfMonth(reference) : reference;
  const end = period === "semanal" ? endOfWeek(reference, { weekStartsOn: 1 })
    : period === "mensal" ? endOfMonth(reference) : reference;
  const rangeLabel = period === "diario" ? format(reference, "dd/MM/yyyy")
    : `${format(start, "dd/MM/yyyy")} a ${format(end, "dd/MM/yyyy")}`;
  const periodLabel = { diario: "Diário", semanal: "Semanal", mensal: "Mensal" }[period];
  const scheduled = jobs
    .filter((job) => (job.job_kind === "rapido" ? "rapido" : "obra") === kind
      && job.due_date >= isoDate(start) && job.due_date <= isoDate(end) && job.stage !== "concluido")
    .sort((a, b) => a.due_date.localeCompare(b.due_date)
      || a.work_order.localeCompare(b.work_order, "pt-BR", { numeric: true }));
  const entries = scheduled.map((job, index) => {
    const lines = [
      `${index + 1}. ${job.client_name} — OS ${job.work_order}`,
      `Serviço: ${job.description}`,
    ];
    if (job.material_name) lines.push(`Material: ${job.material_name}`);
    if (period !== "diario") lines.push(`Entrega: ${job.due_date.split("-").reverse().join("/")}`);
    lines.push(`Etapa: ${STAGE_LABELS[job.stage] ?? job.stage}`);
    return lines.join("\n");
  });
  return {
    count: scheduled.length,
    rangeLabel,
    text: [
      `MARMORARIA FORTE\n${LABELS[kind]} — Resumo ${periodLabel}\n${rangeLabel}`,
      `Serviços pendentes: ${scheduled.length}`,
      entries.length ? entries.join("\n\n") : "Nenhum serviço pendente previsto para este período.",
    ].join("\n\n"),
  };
}

export function summaryWhatsAppLink(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
