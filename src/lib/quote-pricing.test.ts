import { describe, expect, it } from "vitest";
import { QUOTE_MODELS, backLength, frontLength, topArea } from "./quote-pricing";
import { getCountertopOutline, polygonArea } from "./quote-geometry";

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
