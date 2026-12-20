import { describe, expect, it } from "vitest";
import { QUOTE_MODELS, priceQuote, canHaveSink } from "@/lib/quote-pricing";
import { stonePieces, topOutline, outlineArea, kitchenFittings, uReturnLengths } from "@/lib/quote-pieces";
import { kitchenEnvironment } from "@/lib/quote-kitchen";
import { quoteDimensions, sinkLayouts } from "@/lib/quote-dimensions";
import { parseSharedProject, canApproveProject } from "@/lib/shared-quote";

const counters = QUOTE_MODELS.filter((model) => model.counter);
function model(id: string) {
  const model = QUOTE_MODELS.find((model) => model.id === id);
  if (!model) throw new Error(id);
  return model;
}
describe("balcões da referência", () => {
  it("adiciona os 20 projetos à seção de balcões e preserva os dois anteriores", () => {
    expect(counters).toHaveLength(20);
    expect(counters.every((model) => model.category === "balcoes")).toBe(true);
    expect(new Set(QUOTE_MODELS.map((model) => model.id)).size).toBe(QUOTE_MODELS.length);
    expect(model("balcao-mureta").defaults).toMatchObject({ length: 200, depth: 45, sink: "none" });
    expect(model("balcao-mureta-l").defaults).toMatchObject({ length: 200, depth: 45, returnLength: 140, skirt: 10 });
  });
  it("cobra um pé lateral de 98 × 50 cm além do tampo de 220 × 50 cm", () => {
    const m = model("balcao-reto-pe");
    expect(stonePieces(m.shape, m.defaults, m).map((piece) => piece.areaM2)).toEqual([0.49]);
    expect(priceQuote(m, m.defaults, 1000, []).total).toBe(1590);
    expect(priceQuote({ ...m, counter: {} }, m.defaults, 1000, []).total).toBe(1100);
  });
  it("cobra os dois pés do balcão solto e não desenha mureta", () => {
    const m = model("balcao-reto-solto-pes");
    expect(stonePieces(m.shape, m.defaults, m)).toHaveLength(2);
    expect(priceQuote(m, m.defaults, 1000, []).total).toBe(2080);
    expect(kitchenEnvironment(m, m.defaults)).toEqual([]);
  });
  it("inclui cada revestimento de pedra e não cobra a alvenaria", () => {
    const m = model("balcao-l-revestido");
    const result = priceQuote(m, m.defaults, 1000, []);
    expect(result.lines.filter((line) => line.label.startsWith("Revestimento")).map((line) => line.total)).toEqual([2156, 637]);
    expect(kitchenEnvironment(m, m.defaults).length).toBeGreaterThan(0);
    expect(result.total).toBe(4075.5);
  });
  it("usa o mesmo canto chanfrado no tampo e na cobrança", () => {
    const m = model("balcao-l-canto-45");
    expect(topOutline(m.shape, m.defaults, m)).toHaveLength(7);
    expect(priceQuote(m, m.defaults, 1000, []).total).toBeCloseTo(outlineArea(topOutline(m.shape, m.defaults, m)) / 10, 2);
    expect(outlineArea(topOutline(m.shape, m.defaults, m))).toBeLessThan(outlineArea(topOutline(m.shape, m.defaults)));
  });
  it("mantém os retornos em U independentes e os pés nas pontas de cada retorno", () => {
    const m = model("balcao-u-45-pes"), p = { ...m.defaults, leftReturnLength: 150, rightReturnLength: 90 };
    expect(uReturnLengths(p)).toEqual({ left: 150, right: 90 });
    const pieces = stonePieces(m.shape, p, m);
    expect(pieces.find((piece) => piece.id === "counter-leg-left")?.center[2]).toBe(149);
    expect(pieces.find((piece) => piece.id === "counter-leg-right")?.center[2]).toBe(89);
    expect(quoteDimensions(m.shape, p, m).find((dimension) => dimension.id === "return-right")?.cm).toBe(90);
    expect(priceQuote(m, p, 1000, []).lines.find((line) => line.label === "Acabamento 45°")?.qty).toBe(1);
  });
  it("inclui os tampos do segundo nível no preço e permite alterar o desnível", () => {
    const m = model("balcao-pia-reta-niveis"), p = { ...m.defaults, backsplash: 30 };
    expect(stonePieces(m.shape, p, m).find((piece) => piece.id === "counter-upper")).toMatchObject({ areaM2: 0.42, center: [100, 31, -10.5] });
    expect(priceQuote(m, p, 1000, []).lines.find((line) => line.label === "Tampo do balcão alto")?.total).toBe(420);
  });
  it("desenha o vão de passagem sem retirar a pedra que faz a ponte", () => {
    const m = model("balcao-l-passagem");
    expect(quoteDimensions(m.shape, m.defaults, m).find((dimension) => dimension.id === "passage")?.cm).toBe(80);
    expect(kitchenEnvironment(m, m.defaults).filter((box) => box.id.startsWith("counter-mureta-main")).every((box) => box.center[0] + box.size[0] / 2 <= 140)).toBe(true);
    expect(topOutline(m.shape, m.defaults, m)).toEqual(topOutline(m.shape, m.defaults));
  });
  it("permite cuba e deixa recortes sem preço pendentes", () => {
    const m = model("balcao-l-cuba-cooktop"), result = priceQuote(m, m.defaults, 1000, []);
    expect(canHaveSink(m)).toBe(true);
    expect(kitchenFittings(m, m.defaults)?.kind).toBe("cooktop");
    expect(result.lines.find((line) => line.label === "Recorte de cuba")?.unitPrice).toBe(0);
    expect(result.lines.find((line) => line.label === "Recorte de cooktop")?.unitPrice).toBe(0);
    const snapshot = parseSharedProject({ clientName: "Teste", modelId: m.id, params: m.defaults, area: result.area, total: result.total, lines: result.lines, materialName: "Pedra", stoneReference: null, width: 300, height: 200, finish: "polido" });
    expect(snapshot).not.toBeNull();
    if (snapshot) expect(canApproveProject(snapshot)).toBe(false);
  });
  it("mantém todas as muretas fora das cubas", () => {
    for (const m of counters.filter((m) => m.defaults.sink !== "none")) {
      for (const sink of sinkLayouts(m, m.defaults)) {
        for (const box of kitchenEnvironment(m, m.defaults)) {
          const [x, , z] = box.center, [w, , d] = box.size;
          expect(x + w / 2 > (sink.cx - sink.w / 2) * 100 && x - w / 2 < (sink.cx + sink.w / 2) * 100 && z + d / 2 > (sink.cy - sink.h / 2) * 100 && z - d / 2 < (sink.cy + sink.h / 2) * 100, m.name).toBe(false);
        }
      }
    }
  });
});