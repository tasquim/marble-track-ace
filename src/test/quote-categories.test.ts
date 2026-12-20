import { describe, expect, it } from "vitest";
import { QUOTE_CATEGORIES, QUOTE_MODELS, priceQuote, topArea, canHaveSink } from "@/lib/quote-pricing";
import { isAssemblyShape, stonePieces, topOutline } from "@/lib/quote-pieces";

function model(id: string) {
  const result = QUOTE_MODELS.find((m) => m.id === id);
  if (!result) throw new Error(`Missing model ${id}`);
  return result;
}
describe("expanded quote catalog", () => {
  it.each(["soleiras", "peitoris", "rodapes", "filetes", "pingadeiras", "passa-pratos", "balcoes", "ilhas", "nichos", "lavatorios-caixa", "cubas", "lavanderia", "escadas", "mesas", "churrasqueira"])("offers editable models for %s", (category) => {
    expect(QUOTE_CATEGORIES.some((c) => c.id === category)).toBe(true);
    expect(QUOTE_MODELS.filter((m) => m.category === category).length).toBe(category === "balcoes" ? 22 : 2);
  });
  it("preserves all nine original models and uses unique IDs", () => {
    const originalIds = ["bancada-reta", "bancada-l", "bancada-esculpida", "bancada-lisa", "lavatorio-apoio", "lavatorio-esculpido", "lavatorio-suspenso", "canto-reto", "canto-redondo"];
    expect(originalIds.every((id) => QUOTE_MODELS.some((m) => m.id === id))).toBe(true);
    expect(new Set(QUOTE_MODELS.map((m) => m.id)).size).toBe(QUOTE_MODELS.length);
  });
  it("bills a 90 × 15 cm soleira as 0.135 m² of stone, with no sink extras", () => {
    const m = model("soleira-reta");
    expect(priceQuote(m, m.defaults, 500, []).total).toBe(67.5);
    expect(canHaveSink(m)).toBe(false);
  });
  it("bills the vertical 100 × 10 cm rodapé as 0.1 m²", () => {
    const m = model("rodape-reto");
    const result = priceQuote(m, m.defaults, 500, []);
    expect(result.area).toBe(0.1);
    expect(result.total).toBe(50);
  });
  it("adds the shelf's exact cut area only when included", () => {
    const m = model("nicho-reto");
    const without = priceQuote(m, { ...m.defaults, shelf: false }, 1000, []);
    const withShelf = priceQuote(m, { ...m.defaults, shelf: true }, 1000, []);
    expect(withShelf.total - without.total).toBeCloseTo(67.2, 2); // 56 × 12 cm
    expect(stonePieces(m.shape, { ...m.defaults, shelf: true }).find((p) => p.id === "shelf")?.areaM2).toBe(0.0672);
  });
  it("prices staircase treads and actual riser cut height separately", () => {
    const m = model("escada-espelhos");
    expect(priceQuote(m, m.defaults, 500, []).total).toBe(900); // 4 × (100×30 + 100×15)
    expect(priceQuote(m, { ...m.defaults, risers: false }, 500, []).total).toBe(600);
    expect(priceQuote(m, { ...m.defaults, steps: 5 }, 500, []).total).toBe(1125);
  });
  it("bills a round 120 cm top by ellipse area, not its bounding square", () => {
    const m = model("mesa-redonda");
    expect(topArea(m.shape, m.defaults)).toBeCloseTo(Math.PI * 0.36);
    expect(priceQuote(m, m.defaults, 500, []).total).toBe(565.49);
    expect(topOutline(m.shape, m.defaults)).toHaveLength(64);
  });
  it("includes island supports in billed area and rendered cut dimensions", () => {
    const m = model("ilha-laterais");
    const pieces = stonePieces(m.shape, m.defaults);
    expect(pieces).toHaveLength(3);
    expect(pieces.filter((p) => p.id !== "top").map((p) => p.size)).toEqual([[2, 88, 90], [2, 88, 90]]);
    expect(priceQuote(m, m.defaults, 500, []).total).toBe(1782);
  });
  it("uses the existing carved-basin rate once on standalone basins", () => {
    const m = model("cuba-retangular");
    const result = priceQuote(m, m.defaults, 0, [{ code: "cuba_esculpida", name: "Cuba", unit: "un", price: 800 }]);
    expect(result.total).toBe(800);
    expect(result.lines.filter((l) => l.unit === "un")).toHaveLength(1);
  });
  it("does not bill an extra side skirt on basins whose side panels already exist", () => {
    const m = model("cuba-retangular");
    const without = priceQuote(m, { ...m.defaults, sideSkirt: 0 }, 1000, []);
    const withSides = priceQuote(m, { ...m.defaults, sideSkirt: 30 }, 1000, []);
    expect(withSides.total).toBe(without.total);
    expect(withSides.lines.some((line) => line.label === "Saia lateral")).toBe(false);
  });
  it("matches assembly price to the exact pieces consumed by the scene", () => {
    for (const m of QUOTE_MODELS.filter((m) => isAssemblyShape(m.shape))) {
      const params = { ...m.defaults, length: 120, height: 50, depth: 25, thickness: 3 };
      const pieces = stonePieces(m.shape, params);
      expect(pieces.length).toBeGreaterThan(0);
      expect(priceQuote(m, params, 1000, []).total).toBeCloseTo(pieces.reduce((sum, p) => sum + Math.round(p.areaM2 * 100000) / 100, 0), 2);
      expect(pieces.every((p) => p.size.every((v) => v > 0))).toBe(true);
    }
  });
});