import { describe, expect, it } from "vitest";
import { QUOTE_CATEGORIES, QUOTE_MODELS, backLength, frontLength, priceQuote, topArea } from "./quote-pricing";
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
 
  it("extends the L return toward the front, leaving the faucet edge at the back", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "L");
    expect(model).toBeDefined();
    const { length, depth, returnLength } = model!.defaults;
    const outline = getCountertopOutline("L", length, depth, returnLength);
    const zValues = outline.map(([, z]) => z);

    expect(Math.min(...zValues)).toBeCloseTo(-depth / 200);
    expect(Math.max(...zValues)).toBeCloseTo(returnLength / 100 - depth / 200);
    expect(outline.some(([x, z]) => x < 0 && z > depth / 200)).toBe(true);
  });

  it("extends both U returns toward the front and preserves the rear sink edge", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "U");
    expect(model).toBeDefined();
    const { length, depth, returnLength } = model!.defaults;
    const outline = getCountertopOutline("U", length, depth, returnLength);
    const zValues = outline.map(([, z]) => z);

    expect(Math.min(...zValues)).toBeCloseTo(-depth / 200);
    expect(Math.max(...zValues)).toBeCloseTo(returnLength / 100 - depth / 200);
    expect(outline.some(([x, z]) => x < 0 && z > depth / 200)).toBe(true);
    expect(outline.some(([x, z]) => x > 0 && z > depth / 200)).toBe(true);
  });
});

describe("3D sink and cooktop configuration", () => {
  it("keeps the standard sink and cooktop positions separated on a wide counter", () => {
    const layout = getAccessoryLayout({
      shape: "reta",
      length: 180,
      depth: 60,
      returnLength: 0,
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
      shape: "reta",
      length: 180,
      depth: 60,
      returnLength: 0,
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
      shape: "reta",
      length: 90,
      depth: 50,
      returnLength: 0,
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


describe("accessory placement follows the countertop footprint", () => {
  it("keeps every catalog model's default accessories inside its own footprint", () => {
    for (const model of QUOTE_MODELS) {
      const params = model.defaults;
      const layout = getAccessoryLayout({
        shape: model.shape,
        length: params.length,
        depth: params.depth,
        returnLength: params.returnLength,
        sinkEnabled: params.sink !== "none",
        sinkWidth: params.sinkWidth,
        sinkDepth: params.sinkDepth,
        sinkOffsetX: params.sinkOffsetX,
        sinkOffsetZ: params.sinkOffsetZ,
        cooktopEnabled: params.cooktop !== "none",
        cooktopWidth: params.cooktopWidth,
        cooktopDepth: params.cooktopDepth,
        cooktopOffsetX: params.cooktopOffsetX,
        cooktopOffsetZ: params.cooktopOffsetZ,
      });
      expect(layout.isValid, model.id).toBe(true);
    }
  });

  it("allows an accessory on an L or U return when it stays inside the stone", () => {
    for (const shape of ["L", "U"] as const) {
      const layout = getAccessoryLayout({
        shape,
        length: shape === "L" ? 220 : 240,
        depth: 60,
        returnLength: 160,
        sinkEnabled: true,
        sinkWidth: 40,
        sinkDepth: 32,
        sinkOffsetX: -90,
        sinkOffsetZ: 80,
        cooktopEnabled: false,
        cooktopWidth: 60,
        cooktopDepth: 52,
        cooktopOffsetX: 40,
        cooktopOffsetZ: 0,
      });
      expect(layout.sinkFits, shape).toBe(true);
      expect(layout.isValid, shape).toBe(true);
    }
  });

  it("rejects an accessory placed in the open center of a U countertop", () => {
    const layout = getAccessoryLayout({
      shape: "U",
      length: 240,
      depth: 60,
      returnLength: 160,
      sinkEnabled: true,
      sinkWidth: 40,
      sinkDepth: 32,
      sinkOffsetX: 0,
      sinkOffsetZ: 80,
      cooktopEnabled: false,
      cooktopWidth: 60,
      cooktopDepth: 52,
      cooktopOffsetX: 40,
      cooktopOffsetZ: 0,
    });
    expect(layout.fitsFootprint).toBe(false);
    expect(layout.isValid).toBe(false);
  });
});


describe("quote project library catalog", () => {
  it("has unique model ids and at least one model in every visible category", () => {
    const ids = QUOTE_MODELS.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const category of QUOTE_CATEGORIES) {
      expect(QUOTE_MODELS.some((model) => model.category === category.id), category.id).toBe(true);
    }
  });

  it("includes the new countertop families without presenting cabinet structure as finished 3D geometry", () => {
    const categories = new Set(QUOTE_CATEGORIES.map((category) => category.id));
    expect(categories.has("cozinhas")).toBe(true);
    expect(categories.has("balcoes")).toBe(true);
    expect(categories.has("passa-pratos")).toBe(true);
    expect(categories.has("peninsulas")).toBe(true);

    const peninsula = QUOTE_MODELS.find((model) => model.id === "peninsula-reta");
    expect(peninsula?.summary).toContain("sem marcenaria de apoio");
  });

  it("provides a descriptive summary for every selectable model", () => {
    for (const model of QUOTE_MODELS) {
      expect(model.summary.trim().length, model.id).toBeGreaterThan(12);
    }
  });
});
