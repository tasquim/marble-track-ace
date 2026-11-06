import { describe, expect, it } from "vitest";
import { monthlySummary } from "@/lib/monthly-summary";
import type { ProductionStage } from "@/lib/production";

const job = (due_date: string, stage: ProductionStage) => ({ due_date, stage });
const month = new Date(2026, 10, 6);

describe("monthlySummary", () => {
  it("counts only delivery dates in the selected month and year, including both boundaries", () => {
    expect(monthlySummary([
      job("2026-11-01", "aguardando"), job("2026-11-30", "corte"),
      job("2026-10-31", "corte"), job("2026-12-01", "corte"),
      job("2025-11-06", "corte"),
    ], month).total).toBe(2);
  });

  it("counts completed services and performed measurements from the final stage", () => {
    expect(monthlySummary([job("2026-11-06", "concluido"), job("2026-11-07", "medicao")], month).completed).toBe(1);
  });

  it("includes all unfinished stages in the active total", () => {
    const stages: ProductionStage[] = ["aguardando", "medicao", "corte", "acabamento", "instalacao", "concluido"];
    expect(monthlySummary(stages.map((stage) => job("2026-11-06", stage)), month).active).toBe(5);
  });

  it("calculates rounded completion percentage, not on-time delivery", () => {
    expect(monthlySummary([
      job("2026-11-01", "concluido"), job("2026-11-02", "corte"), job("2026-11-03", "instalacao"),
    ], month).completionRate).toBe(33);
  });

  it("returns zero totals and a finite zero rate for an empty month", () => {
    expect(monthlySummary([], month)).toEqual({ total: 0, completed: 0, active: 0, completionRate: 0 });
  });
});