import { format } from "date-fns";
import { isoDate, STAGE_LABELS, type PublicJob, type MeasurementJob } from "@/lib/production";

export type SummaryKind = "obra" | "rapido" | "medicao";
type SummaryJob = PublicJob | MeasurementJob;
const LABELS: Record<SummaryKind, string> = {
  obra: "Obras",
  rapido: "Serviços rápidos",
  medicao: "Medições",
};

/** Use only the approved public fields; never serialize full records into WhatsApp. */
export function dailySummary(jobs: SummaryJob[], kind: SummaryKind, today: Date) {
  const scheduled = jobs
    .filter((job) => job.due_date === isoDate(today) && job.stage !== "concluido")
    .sort((a, b) => a.work_order.localeCompare(b.work_order, "pt-BR", { numeric: true }));
  const entries = scheduled.map((job, index) => {
    const lines = [
      `${index + 1}. ${job.client_name} — OS ${job.work_order}`,
      `Serviço: ${job.description}`,
    ];
    if (kind === "medicao") {
      if ("address" in job && job.address) lines.push(`Endereço: ${job.address}`);
    } else {
      if ("material_name" in job && job.material_name) lines.push(`Material: ${job.material_name}`);
      lines.push(`Etapa: ${STAGE_LABELS[job.stage] ?? job.stage}`);
    }
    return lines.join("\n");
  });
  return {
    count: scheduled.length,
    text: [
      `MARMORARIA FORTE\n${LABELS[kind]} — ${format(today, "dd/MM/yyyy")}`,
      entries.length ? entries.join("\n\n") : "Nenhum serviço pendente previsto para hoje.",
    ].join("\n\n"),
  };
}

export function summaryWhatsAppLink(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}