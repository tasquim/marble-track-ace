import { describe, expect, it } from "vitest";
import { formatDuration } from "@/lib/production";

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
