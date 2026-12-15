import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuoteEditor } from "@/components/quote-editor";

const legacyQuote = {
  id: "legacy-u",
  client_name: "Cliente U antigo",
  phone: null,
  notes: null,
  model_id: "bancada-u",
  material_id: "stone",
  params: { length: 260, depth: 60, thickness: 2, returnLength: 110 },
  status: "rascunho",
  area_m2: 2.2,
  total: 1000,
  breakdown: [],
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => ({
      select: () => table === "quote_shares"
        ? Promise.resolve({ data: [] })
        : { order: () => Promise.resolve({ data: table === "quotes" ? [legacyQuote] : [] }) },
    }),
    rpc: vi.fn(),
  },
}));
vi.mock("@/hooks/use-stone-photo", () => ({ useStonePhoto: () => ({ url: null }) }));
vi.mock("@/components/quote-scene", () => ({ default: () => null }));
vi.mock("@/components/quote-model-preview", () => ({ QuoteModelPreview: () => null }));

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe("retornos independentes da bancada em U", () => {
  it("abre um orçamento antigo com 110 cm nos dois lados e altera somente o esquerdo", async () => {
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    const open = await screen.findByRole("button", { name: "Abrir orçamento de Cliente U antigo" });
    await act(async () => { fireEvent.click(open); });
    const left = screen.getByLabelText("Retorno esquerdo");
    const right = screen.getByLabelText("Retorno direito");
    expect(left).toHaveValue(110);
    expect(right).toHaveValue(110);
    fireEvent.change(left, { target: { value: "120" } });
    fireEvent.blur(left);
    expect(left).toHaveValue(120);
    expect(right).toHaveValue(110);
  });
});
