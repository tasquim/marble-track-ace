import { describe, expect, it } from "vitest";

import { stageWorkerRows } from "@/lib/production";

describe("stageWorkerRows", () => {
  it("returns one row per stage with team, in order corte/acabamento/instalação", () => {
    const rows = stageWorkerRows({
      cutting_workers: "Matheus",
      finishing_workers: "Gustavo",
      installation_workers: "Gabriel",
    });
    expect(rows).toEqual([
      { stage: "corte", label: "Corte", workers: "Matheus" },
      { stage: "acabamento", label: "Acabamento", workers: "Gustavo" },
      { stage: "instalacao", label: "Instalação", workers: "Gabriel" },
    ]);
  });

  it("omits stages without a team (null, empty or whitespace)", () => {
    const rows = stageWorkerRows({
      cutting_workers: undefined,
      finishing_workers: "   ",
      installation_workers: undefined,
    });
    expect(rows).toEqual([]);
  });

  it("trims team names", () => {
    const rows = stageWorkerRows({ cutting_workers: "  Matheus, ZTeste  " });
    expect(rows).toEqual([{ stage: "corte", label: "Corte", workers: "Matheus, ZTeste" }]);
  });
});
