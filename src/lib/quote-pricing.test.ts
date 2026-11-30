import { describe, expect, it } from "vitest";
import { QUOTE_MODELS, backLength, frontLength, priceQuote, topArea } from "./quote-pricing";
import { getAccessoryLayout, getCountertopOutline, polygonArea } from "./quote-geometry";

describe("quote 3D shapes", () => {
  it("calculates an L countertop top area with its return", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "L");
    expect(model).toBeDefined();
    expect(topArea("L", model!.defaults)).toBeCloseTo((220 * 60 + (160 - 60) * 60) / 10000);
  });

  it("calculates a U countertop with two returns", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "U");
    expect(model).toBeDefined();
    const params = model!.defaults;
    expect(topArea("U", params)).toBeCloseTo((params.length * params.depth + 2 * (params.returnLength - params.depth) * params.depth) / 10000);
    expect(frontLength("U", params)).toBeCloseTo(params.length + 2 * (params.returnLength - params.depth));
    expect(backLength("U", params)).toBeCloseTo(params.length + 2 * (params.returnLength - params.depth));
  });

  it("keeps island models rectangular and independent of return length", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "ilha");
    expect(model).toBeDefined();
    expect(topArea("ilha", model!.defaults)).toBeCloseTo(model!.defaults.length * model!.defaults.depth / 10000);
  });
});

describe("3D countertop footprints", () => {
  it("keeps the rendered top footprint aligned with the pricing area for every catalog model", () => {
    for (const model of QUOTE_MODELS) {
      const outline = getCountertopOutline(
        model.shape,
        model.defaults.length,
        model.defaults.depth,
        model.defaults.returnLength,
      );
      expect(polygonArea(outline)).toBeCloseTo(
        topArea(model.shape, model.defaults),
        3,
      );
    }
  });

  it("creates a concave footprint for an L countertop", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "L");
    expect(model).toBeDefined();
    const outline = getCountertopOutline(
      "L",
      model!.defaults.length,
      model!.defaults.depth,
      model!.defaults.returnLength,
    );
    expect(outline).toHaveLength(6);
    expect(polygonArea(outline)).toBeGreaterThan(
      (model!.defaults.length * model!.defaults.depth) / 10000,
    );
  });

  it("creates a U footprint with an open center between its two returns", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "U");
    expect(model).toBeDefined();
    const outline = getCountertopOutline(
      "U",
      model!.defaults.length,
      model!.defaults.depth,
      model!.defaults.returnLength,
    );
    expect(outline).toHaveLength(8);
    expect(polygonArea(outline)).toBeCloseTo(
      topArea("U", model!.defaults),
      3,
    );
  });
});

describe("3D sink and cooktop configuration", () => {
  it("keeps the standard sink and cooktop positions separated on a wide counter", () => {
    const layout = getAccessoryLayout({
      length: 180,
      depth: 60,
      sinkEnabled: true,
      sinkWidth: 40,
      sinkDepth: 32,
      sinkOffsetX: -40,
      sinkOffsetZ: 0,
      cooktopEnabled: true,
      cooktopWidth: 60,
      cooktopDepth: 52,
      cooktopOffsetX: 40,
      cooktopOffsetZ: 0,
    });
    expect(layout.overlaps).toBe(false);
    expect(layout.sink.x).toBeLessThan(layout.cooktop.x);
  });

  it("detects when the sink and cooktop overlap", () => {
    const layout = getAccessoryLayout({
      length: 180,
      depth: 60,
      sinkEnabled: true,
      sinkWidth: 40,
      sinkDepth: 32,
      sinkOffsetX: 0,
      sinkOffsetZ: 0,
      cooktopEnabled: true,
      cooktopWidth: 60,
      cooktopDepth: 52,
      cooktopOffsetX: 0,
      cooktopOffsetZ: 0,
    });
    expect(layout.overlaps).toBe(true);
  });

  it("clamps an accessory to the available front deck", () => {
    const layout = getAccessoryLayout({
      length: 90,
      depth: 50,
      sinkEnabled: true,
      sinkWidth: 40,
      sinkDepth: 32,
      sinkOffsetX: -200,
      sinkOffsetZ: -200,
      cooktopEnabled: false,
      cooktopWidth: 60,
      cooktopDepth: 52,
      cooktopOffsetX: 0,
      cooktopOffsetZ: 0,
    });
    expect(layout.sink.x).toBeGreaterThanOrEqual(-0.45);
    expect(layout.sink.z).toBeGreaterThanOrEqual(-0.25);
    expect(layout.sink.x - layout.sink.width / 2).toBeGreaterThanOrEqual(-0.45);
    expect(layout.sink.z - layout.sink.depth / 2).toBeGreaterThanOrEqual(-0.25);
  });

  it("adds a priced cooktop cutout when the accessory is enabled", () => {
    const model = QUOTE_MODELS[0];
    expect(model).toBeDefined();
    const result = priceQuote(
      model!,
      { ...model!.defaults, cooktop: "gas" },
      100,
      [{ code: "recorte_cooktop", name: "Recorte para cooktop", unit: "un", price: 250 }],
    );
    expect(result.lines.some((line) => line.label === "Recorte para cooktop" && line.total === 250)).toBe(true);
  });

  it("adds the above-counter basin as a priced accessory", () => {
    const model = QUOTE_MODELS.find((entry) => entry.id === "lavatorio-apoio");
    expect(model).toBeDefined();
    const result = priceQuote(
      model!,
      model!.defaults,
      100,
      [{ code: "cuba_apoio", name: "Cuba de apoio", unit: "un", price: 320 }],
    );
    expect(result.lines.some((line) => line.label === "Cuba de apoio" && line.total === 320)).toBe(true);
  });
});
