import { describe, expect, it } from "vitest";
import { dailySummary, productionSummary, summaryWhatsAppLink } from "@/lib/daily-summary";
import type { PublicJob } from "@/lib/production";

const today = new Date(2026, 10, 4, 8, 53);
const job = {
  client_name: "João", work_order: "123", description: "Soleira",
  due_date: "2026-11-04", stage: "instalacao", material_name: "Preto São Gabriel",
  address: "ENDEREÇO PRIVADO", phone: "TELEFONE PRIVADO",
  payment_details: "PAGAMENTO PRIVADO", total_amount: 98765,
} as unknown as PublicJob;

describe("daily WhatsApp summary", () => {
  it("includes Monday through Sunday in the weekly summary", () => {
    const jobs = ["2026-11-01", "2026-11-02", "2026-11-08", "2026-11-09"].map(due_date => ({ ...job, due_date }));
    expect(productionSummary(jobs, "obra", today, "semanal").count).toBe(2);
  });
  it("includes only the reference calendar month in the monthly summary", () => {
    const jobs = ["2026-10-31", "2026-11-01", "2026-11-30", "2026-12-01"].map(due_date => ({ ...job, due_date }));
    expect(productionSummary(jobs, "obra", today, "mensal").count).toBe(2);
  });
  it("keeps category and pending status restrictions for all periods", () => {
    for (const period of ["diario", "semanal", "mensal"] as const) {
      expect(productionSummary([job, { ...job, job_kind: "rapido" }, { ...job, stage: "concluido" }], "obra", today, period).count).toBe(1);
    }
  });
  it("never shares private fields in weekly or monthly summaries", () => {
    for (const period of ["semanal", "mensal"] as const) {
      const { text } = productionSummary([job], "obra", today, period);
      for (const value of ["ENDEREÇO PRIVADO", "TELEFONE PRIVADO", "PAGAMENTO PRIVADO", "98765"]) expect(text).not.toContain(value);
    }
  });
  it("includes only today's pending services, not past, future or completed jobs", () => {
    const result = dailySummary([
      job, { ...job, due_date: "2026-11-03" },
      { ...job, due_date: "2026-11-05" }, { ...job, stage: "concluido" },
    ], "obra", today);
    expect(result.count).toBe(1);
  });
  it("shares only approved production fields, never addresses, phones or payment", () => {
    const { text } = dailySummary([job], "obra", today);
    expect(text).toContain("Preto São Gabriel");
    expect(text).toContain("OS 123");
    for (const value of ["ENDEREÇO PRIVADO", "TELEFONE PRIVADO", "PAGAMENTO PRIVADO", "98765"]) {
      expect(text).not.toContain(value);
    }
  });
  it("encodes accents, line breaks and ampersands without choosing a recipient", () => {
    const text = "João & equipe\nOS 123";
    const url = new URL(summaryWhatsAppLink(text));
    expect(url.searchParams.get("text")).toBe(text);
    expect(url.pathname).toBe("/");
  });
  it("sends the edited preview rather than the original summary for each period", () => {
    for (const period of ["diario", "semanal", "mensal"] as const) {
      const original = productionSummary([job], "obra", today, period).text;
      const edited = original.replace("Soleira", "Soleira revisada") + "\nEquipe: conferir acabamento";
      const sent = new URL(summaryWhatsAppLink(edited)).searchParams.get("text");
      expect(sent).toBe(edited);
      expect(sent).not.toBe(original);
    }
  });
});
