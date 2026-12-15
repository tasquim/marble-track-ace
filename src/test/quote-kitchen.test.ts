import { describe, expect, it } from "vitest";
import { QUOTE_MODELS, priceQuote, topArea, frontLength, backLength } from "@/lib/quote-pricing";
import { edgeLength, edgeRuns, kitchenFittings, sideSkirtLength, stonePieces, topOutline, outlineArea, uReturnLengths } from "@/lib/quote-pieces";
import { kitchenEnvironment } from "@/lib/quote-kitchen";
import { quoteDimensions, sinkLayout } from "@/lib/quote-dimensions";
import { parseSharedProject } from "@/lib/shared-quote";

function model(id: string) {
  const m = QUOTE_MODELS.find((m) => m.id === id);
  if (!m) throw new Error(id);
  return m;
}
describe("kitchen reference projects", () => {
  it("provides all eighteen reference projects without changing legacy IDs", () => {
    expect(QUOTE_MODELS.filter((m) => m.kitchen)).toHaveLength(18);
    expect(model("bancada-reta").defaults.length).toBe(180);
    expect(model("bancada-l").defaults.returnLength).toBe(160);
  });
  it("bills U-shaped stone without the central void", () => {
    const m = model("bancada-u");
    expect(topArea(m.shape, m.defaults)).toBeCloseTo(1.92);
    expect(outlineArea(topOutline(m.shape, m.defaults)) / 10000).toBeCloseTo(1.92);
    expect(quoteDimensions(m.shape, m.defaults).find((d) => d.id === "return-left")?.cm).toBe(90);
    expect(quoteDimensions(m.shape, m.defaults).find((d) => d.id === "return-right")?.cm).toBe(90);
  });
  it("edits each U return independently in geometry, dimensions and billed area", () => {
    const m = model("bancada-u");
    const p = { ...m.defaults, leftReturnLength: 120, rightReturnLength: 80 };
    const outline = topOutline(m.shape, p);
    expect(outline[2]).toEqual([260, 80]);
    expect(outline[7]).toEqual([0, 120]);
    expect(topArea(m.shape, p)).toBeCloseTo(2.04);
    expect(sideSkirtLength(m.shape, p)).toBe(200);
    const dimensions = quoteDimensions(m.shape, p);
    expect(dimensions.find((d) => d.id === "return-left")?.cm).toBe(120);
    expect(dimensions.find((d) => d.id === "return-right")?.cm).toBe(80);
    expect(topArea(m.shape, { ...p, leftReturnLength: 90 })).toBeCloseTo(1.86);
    expect(uReturnLengths({ ...p, leftReturnLength: undefined })).toEqual({ left: 90, right: 80 });
  });
  it.each(["pia-chanfrada", "pia-arredondada", "bancada-u", "pia-mesa-acoplada"])("shares top and edge geometry with pricing for %s", (id) => {
    const m = model(id), p = m.defaults, runs = edgeRuns(m.shape, p);
    expect(topArea(m.shape, p)).toBeCloseTo(outlineArea(topOutline(m.shape, p)) / 10000);
    expect(frontLength(m.shape, p)).toBeCloseTo(runs.front.reduce((sum, e) => sum + edgeLength(e), 0));
    expect(backLength(m.shape, p)).toBeCloseTo(runs.back.reduce((sum, e) => sum + edgeLength(e), 0));
  });
  it("keeps illustrative furniture out of every inset sink", () => {
    for (const m of QUOTE_MODELS.filter((item) => item.kitchen && (item.defaults.sink === "sobrepor" || item.defaults.sink === "esculpida"))) {
      const p = m.defaults, sink = sinkLayout(m.shape, p);
      const depth = Math.min(17, p.depth * 0.28);
      const bounds = {
        x0: (sink.cx - sink.w / 2) * 100, x1: (sink.cx + sink.w / 2) * 100,
        y0: -depth, y1: 0,
        z0: (sink.cy - sink.h / 2) * 100, z1: (sink.cy + sink.h / 2) * 100,
      };
      const overlaps = kitchenEnvironment(m, p).filter((box) => {
        const [w, h, d] = box.size, [x, y, z] = box.center;
        return x - w / 2 < bounds.x1 && x + w / 2 > bounds.x0
          && y - h / 2 < bounds.y1 && y + h / 2 > bounds.y0
          && z - d / 2 < bounds.z1 && z + d / 2 > bounds.z0;
      }).map((box) => box.id);
      expect(overlaps, m.name).toEqual([]);
    }
  });
  it("includes the stone piano support but not illustrative cabinets", () => {
    const m = model("pia-pe-piano");
    expect(stonePieces(m.shape, m.defaults).find((p) => p.id === "piano-leg")?.areaM2).toBeCloseTo(0.498);
    const p = { ...m.defaults, skirt: 0, backsplash: 0, sideSkirt: 0, sink: "none" as const, faucetHoles: 0, miter45: false };
    expect(priceQuote(m, p, 1000, []).total).toBe(1818);
    expect(kitchenEnvironment(m, p).length).toBeGreaterThan(0);
  });
  it("charges actual stone cabinet panels, not illustrative appliances", () => {
    const m = model("bancada-gabinete-pedra");
    expect(stonePieces(m.shape, m.defaults).map((p) => p.id)).toEqual(["cabinet-left", "cabinet-right", "cabinet-base", "cabinet-back"]);
    expect(kitchenEnvironment(m, m.defaults)).toEqual([]);
    const washer = model("pia-lavadora");
    const ordinary = { ...washer, kitchen: { base: "armario" as const } };
    expect(kitchenEnvironment(washer, washer.defaults).some((p) => p.id === "washer")).toBe(true);
    expect(priceQuote(washer, washer.defaults, 500, [])).toEqual(priceQuote(ordinary, washer.defaults, 500, []));
  });
  it.each(["pia-escorredor", "bancada-calha", "bancada-l-cooktop"])("marks missing or zero machining price as pending for %s", (id) => {
    const m = model(id);
    const fitting = kitchenFittings(m, m.defaults);
    expect(fitting).not.toBeNull();
    const missing = priceQuote(m, m.defaults, 500, []);
    expect(missing.lines.at(-1)?.unitPrice).toBe(0);
    const code = id === "pia-escorredor" ? "escorredor_usinado" : id === "bancada-calha" ? "recorte_calha" : "recorte_cooktop";
    const priced = priceQuote(m, m.defaults, 500, [{ code, name: "Usinagem", unit: "un", price: 100 }]);
    expect(priced.total - missing.total).toBe(100);
  });
  it("restores new model geometry from the allowlisted public snapshot", () => {
    const m = model("bancada-u");
    const parsed = parseSharedProject({ clientName: "Teste", modelId: m.id, params: m.defaults, area: 2, total: 1000, lines: [], materialName: "Pedra", stoneReference: null, width: 300, height: 200, finish: "polido" });
    expect(parsed?.params.returnLength).toBe(90);
    expect(parsed?.params.leftReturnLength).toBe(90);
    expect(parsed?.params.rightReturnLength).toBe(90);
    expect(model(parsed?.modelId ?? "").shape).toBe("U");
    const legacy = parseSharedProject({ clientName: "Antigo", modelId: m.id, params: { ...m.defaults, returnLength: 110, leftReturnLength: undefined, rightReturnLength: undefined }, area: 2, total: 1000, lines: [], materialName: "Pedra", stoneReference: null, width: 300, height: 200, finish: "polido" });
    expect(legacy).not.toBeNull();
    if (legacy) expect(uReturnLengths(legacy.params)).toEqual({ left: 110, right: 110 });
  });
});