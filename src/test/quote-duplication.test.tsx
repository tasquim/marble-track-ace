import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuoteEditor } from "@/components/quote-editor";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), update: vi.fn(), rpc: vi.fn(), remove: vi.fn(), eq: vi.fn(), single: vi.fn() }));
const original = {
  id: "original", client_name: "Cliente original", phone: "11999990000",
  notes: "Observação original", model_id: "soleira-reta", material_id: "stone",
  params: { length: 135, depth: 20, thickness: 2, sideSkirt: 12 },
  status: "aprovado", area_m2: 0.27, total: 123.45,
  breakdown: [{ label: "Soleira reta", qty: 0.27, unit: "m²", unitPrice: 457.22, total: 123.45 }],
};
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => ({
    select: () => table === "quote_shares"
      ? Promise.resolve({ data: [{ quote_id: "original", token: "a".repeat(64), active: true }] })
      : { order: () => Promise.resolve({ data: table === "quotes" ? [original] : [] }) },
    insert: mocks.insert, update: mocks.update,
    delete: mocks.remove,
  }), rpc: mocks.rpc,
} }));
vi.mock("@/hooks/use-stone-photo", () => ({ useStonePhoto: () => ({ url: null }) }));
vi.mock("@/components/quote-scene", () => ({ default: () => null }));
vi.mock("@/components/quote-model-preview", () => ({ QuoteModelPreview: () => null }));

function tab(name: string) {
  fireEvent.mouseDown(screen.getByRole("tab", { name }), { button: 0, ctrlKey: false });
}
beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe("exclusão de orçamento", () => {
  beforeEach(() => {
    mocks.remove.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ select: () => ({ single: mocks.single }) });
    mocks.single.mockResolvedValue({ data: { id: "original" }, error: null });
  });
  afterEach(() => vi.restoreAllMocks());
  it("não exclui quando a confirmação é cancelada", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir orçamento de Cliente original" }));
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Abrir orçamento de Cliente original" })).toBeInTheDocument();
  });
  it("exclui somente o orçamento confirmado e remove da lista", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir orçamento de Cliente original" }));
    await screen.findByText("Nenhum orçamento salvo");
    expect(mocks.eq).toHaveBeenCalledWith("id", "original");
  });
  it("mantém o orçamento quando a exclusão falha", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    mocks.single.mockResolvedValue({ data: null, error: { message: "denied" } });
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir orçamento de Cliente original" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Excluir orçamento de Cliente original" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Abrir orçamento de Cliente original" })).toBeInTheDocument();
  });
  it("volta para a lista ao excluir no editor e não oferece excluir uma cópia não salva", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Abrir orçamento de Cliente original" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir orçamento" }));
    await screen.findByText("Nenhum orçamento salvo");
    expect(screen.queryByText("Orçamento salvo")).not.toBeInTheDocument();
  });
});

describe("duplicação de orçamento", () => {
  it("abre a cópia como novo rascunho, sem salvar nem atualizar o original", async () => {
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    const duplicate = await screen.findByRole("button", { name: "Duplicar orçamento de Cliente original" });
    await act(async () => { fireEvent.click(duplicate); });
    expect(screen.getByText("Orçamento novo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Excluir orçamento" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Comprimento")).toHaveValue(135);
    expect(screen.getByLabelText("Saia nas laterais (0 = sem)")).toHaveValue(12);
    tab("Cliente");
    expect(screen.getByRole("textbox", { name: "Cliente" })).toHaveValue("Cliente original");
    expect(screen.getByLabelText("WhatsApp do cliente")).toHaveValue("11999990000");
    expect(screen.getByLabelText("Observações do orçamento")).toHaveValue("Observação original");
    expect(screen.getByRole("combobox", { name: "Status do orçamento" })).toHaveTextContent("Rascunho");
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("mantém a composição salva até alterar medidas ou material", async () => {
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    const duplicate = await screen.findByRole("button", { name: "Duplicar orçamento de Cliente original" });
    await act(async () => { fireEvent.click(duplicate); });
    tab("Valores");
    expect(screen.getAllByText("R$ 123,45")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Recalcular com os preços atuais" })).toBeVisible();
    fireEvent.change(screen.getByLabelText("Comprimento"), { target: { value: "150" } });
    fireEvent.blur(screen.getByLabelText("Comprimento"));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Recalcular com os preços atuais" })).not.toBeInTheDocument());
  });
  it("duplica também no editor e preserva as alterações não salvas", async () => {
    render(<QuoteEditor materials={[]} onCreateService={vi.fn()} />);
    const open = await screen.findByRole("button", { name: "Abrir orçamento de Cliente original" });
    await act(async () => { fireEvent.click(open); });
    tab("Cliente");
    fireEvent.change(screen.getByRole("textbox", { name: "Cliente" }), { target: { value: "Outro cliente" } });
    fireEvent.click(screen.getByRole("button", { name: "Duplicar orçamento" }));
    expect(screen.getByText("Orçamento novo")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Cliente" })).toHaveValue("Outro cliente");
    expect(screen.getByRole("combobox", { name: "Status do orçamento" })).toHaveTextContent("Rascunho");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Orçamentos" }));
    expect(confirm).toHaveBeenCalledWith("Descartar as alterações não salvas deste orçamento?");
    expect(screen.getByText("Orçamento novo")).toBeInTheDocument();
    confirm.mockRestore();
  });
});
