import { describe, expect, it } from "vitest";

import {
  isOverdue,
  isStillOpen,
  overdueDays,
  stageCounts,
  STAGES,
  STAGE_BADGE,
  STAGE_LABELS,
  STAGE_ON_DARK,
} from "@/lib/production";

describe("Production steps", () => {
  it("counts each service in its current stage, including zero totals", () => {
    const counts = stageCounts([
      { stage: "corte" }, { stage: "corte" }, { stage: "acabamento" },
      { stage: "instalacao" }, { stage: "concluido" },
    ]);
    expect(counts.map(({ value, count }) => [value, count])).toEqual([
      ["aguardando", 0], ["corte", 2], ["acabamento", 1], ["instalacao", 1], ["concluido", 1],
    ]);
  });
  it("offers exactly the five steps the shop works with, in order", () => {
    expect(STAGES.map((stage) => stage.label)).toEqual([
      "Aguardando",
      "Corte",
      "Acabamento",
      "Instalação",
      "Concluído",
    ]);
  });

  it("keeps the removed Medição step out of every step list and label", () => {
    expect(STAGES.map((stage) => stage.value)).not.toContain("medicao");
    expect(Object.keys(STAGE_LABELS)).not.toContain("medicao");
    expect(Object.keys(STAGE_BADGE)).not.toContain("medicao");
  });

  it("gives every step its own colored badge so the agenda stays scannable", () => {
    for (const stage of STAGES) {
      const badge = STAGE_BADGE[stage.value];
      expect(badge).toContain(`border-stage-${stage.value}`);
      expect(badge).toContain(`bg-stage-${stage.value}`);
      expect(badge).toMatch(new RegExp(`text-stage-${stage.value}(-text)?`));
    }
  });

  it("gives every step a readable color for the black overdue strip", () => {
    for (const stage of STAGES) {
      expect(STAGE_ON_DARK[stage.value]).toBe(`text-stage-${stage.value}-on-dark`);
    }
  });
});

describe("Late work", () => {
  const past = "2020-01-15";

  it("does not treat installation as late, the same way finished work is not late", () => {
    expect(isOverdue({ due_date: past, stage: "instalacao" })).toBe(false);
    expect(isOverdue({ due_date: past, stage: "concluido" })).toBe(false);
  });

  it("still treats waiting, cutting and finishing work as late once the date has passed", () => {
    expect(isOverdue({ due_date: past, stage: "aguardando" })).toBe(true);
    expect(isOverdue({ due_date: past, stage: "corte" })).toBe(true);
    expect(isOverdue({ due_date: past, stage: "acabamento" })).toBe(true);
  });

  it("returns no late days for completed or installed work", () => {
    expect(overdueDays({ due_date: past, stage: "concluido" })).toBe(0);
    expect(overdueDays({ due_date: past, stage: "instalacao" })).toBe(0);
    expect(overdueDays({ due_date: past, stage: "corte" })).toBeGreaterThan(0);
  });

  it("keeps open work reachable in the agenda even when it is no longer flagged late", () => {
    expect(isStillOpen({ stage: "instalacao" })).toBe(true);
    expect(isStillOpen({ stage: "concluido" })).toBe(false);
  });
});
