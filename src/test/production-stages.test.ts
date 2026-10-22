import { describe, expect, it } from "vitest";

import { STAGES, STAGE_BADGE, STAGE_LABELS, STAGE_ON_DARK } from "@/lib/production";

describe("Production steps", () => {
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
