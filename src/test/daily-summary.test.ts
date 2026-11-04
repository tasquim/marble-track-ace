import { describe, expect, it } from "vitest";
import { dailySummary, summaryWhatsAppLink } from "@/lib/daily-summary";
import type { PublicJob, MeasurementJob } from "@/lib/production";

const today = new Date(2026, 10, 4, 8, 53);
const job = {
  client_name: "João", work_order: "123", description: "Soleira",
  due_date: "2026-11-04", stage: "instalacao", material_name: "Preto São Gabriel",
  address: "ENDEREÇO PRIVADO", phone: "TELEFONE PRIVADO",
  payment_details: "PAGAMENTO PRIVADO", total_amount: 98765,
} as unknown as PublicJob;

describe("daily WhatsApp summary", () => {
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
  it("allows the already public measurement address but no phone or payment", () => {
    const measurement = { ...job, address: "Rua Central, Centro" } as unknown as MeasurementJob;
    const { text } = dailySummary([measurement], "medicao", today);
    expect(text).toContain("Rua Central, Centro");
    expect(text).not.toContain("TELEFONE PRIVADO");
    expect(text).not.toContain("PAGAMENTO PRIVADO");
    expect(text).not.toContain("Preto São Gabriel");
  });
  it("encodes accents, line breaks and ampersands without choosing a recipient", () => {
    const text = "João & equipe\nOS 123";
    const url = new URL(summaryWhatsAppLink(text));
    expect(url.searchParams.get("text")).toBe(text);
    expect(url.pathname).toBe("/");
  });
});