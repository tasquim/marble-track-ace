import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuoteGallery } from "@/components/quote-gallery";
import { QUOTE_MODELS } from "@/lib/quote-pricing";

vi.mock("@/components/quote-model-preview", () => ({ QuoteModelPreview: () => null }));
afterEach(cleanup);

describe("galeria unificada de lavatórios", () => {
  it("reúne todos os tipos de lavatórios e bancadas coletivas sem incluir pias de cozinha", () => {
    const onChoose = vi.fn();
    render(<QuoteGallery category="lavatorios" onCategory={vi.fn()} onChoose={onChoose} onBack={vi.fn()} />);
    const bathroomModels = QUOTE_MODELS.filter((m) => m.category.startsWith("lavatorios") || m.category === "bancadas-coletivas");
    for (const model of bathroomModels) {
      fireEvent.click(screen.getByRole("button", { name: model.name }));
      expect(onChoose).toHaveBeenLastCalledWith(model);
    }
    expect(screen.queryByRole("button", { name: "Bancada reta" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Bancadas coletivas \d+$/ })).not.toBeInTheDocument();
  });

  it("oferece somente Lavatórios como entrada para os grupos reunidos", () => {
    const onCategory = vi.fn();
    render(<QuoteGallery category="all" onCategory={onCategory} onChoose={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^Lavatórios \d+ modelos$/ }));
    expect(onCategory).toHaveBeenCalledWith("lavatorios");
    for (const name of ["Lavatórios de canto", "Lavatórios especiais", "Lavatórios caixa e de torre", "Bancadas coletivas"]) {
      expect(screen.queryByRole("button", { name: new RegExp(`^${name}`) })).not.toBeInTheDocument();
    }
  });
});