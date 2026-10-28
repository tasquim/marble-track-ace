import { describe, expect, it } from "vitest";
import { formatDuration, stageTimeRows } from "@/lib/production";

describe("Tempo por etapa", () => {
  it("mostra horas e minutos", () => {
    expect(formatDuration("2026-10-26T10:00:00Z", "2026-10-26T13:40:00Z")).toBe("3h40");
  });
  it("mostra dias e horas", () => {
    expect(formatDuration("2026-10-26T10:00:00Z", "2026-10-27T12:00:00Z")).toBe("1 dia e 2h");
  });
  it("mostra minutos curtos", () => {
    expect(formatDuration("2026-10-26T10:00:00Z", "2026-10-26T10:25:00Z")).toBe("25min");
  });
});

describe("Tempos no visualizador da OS", () => {
  it("mostra tempo de etapas encerradas e marca a etapa em andamento", () => {
    const rows = stageTimeRows({
      corte_started_at: "2026-10-26T10:00:00Z",
      corte_finished_at: "2026-10-26T13:40:00Z",
      acabamento_started_at: "2026-10-27T09:00:00Z",
      acabamento_finished_at: null,
      instalacao_started_at: null,
      instalacao_finished_at: null,
    });
    expect(rows.map((row) => row.label)).toEqual(["Corte", "Acabamento"]);
    expect(rows[0]).toMatchObject({ duration: "3h40" });
    expect(rows[1]).toMatchObject({ duration: null, startedAt: "2026-10-27T09:00:00Z" });
  });
  it("não mostra bloco quando nenhuma etapa foi marcada", () => {
    expect(
      stageTimeRows({
        corte_started_at: null,
        corte_finished_at: null,
        acabamento_started_at: null,
        acabamento_finished_at: null,
        instalacao_started_at: null,
        instalacao_finished_at: null,
      }),
    ).toEqual([]);
  });
});
