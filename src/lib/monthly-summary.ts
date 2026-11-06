import type { AgendaJob } from "@/lib/production";
import { isoDate } from "@/lib/production";

/** Monthly totals use scheduled delivery dates, never agenda search or stage filters. */
export function monthlySummary(
  jobs: ReadonlyArray<Pick<AgendaJob, "due_date" | "stage">>,
  month: Date,
) {
  const prefix = isoDate(month).slice(0, 7);
  const scheduled = jobs.filter((job) => job.due_date.slice(0, 7) === prefix);
  const total = scheduled.length;
  const completed = scheduled.filter((job) => job.stage === "concluido").length;
  return {
    total,
    completed,
    active: total - completed,
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}