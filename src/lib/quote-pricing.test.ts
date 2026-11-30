import { describe, expect, it } from "vitest";
import { QUOTE_MODELS, backLength, frontLength, topArea } from "./quote-pricing";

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
    expect(backLength("U", params)).toBeCloseTo(params.length + 2 * (params.returnLength - params.depth));
  });

  it("keeps island models rectangular and independent of return length", () => {
    const model = QUOTE_MODELS.find((entry) => entry.shape === "ilha");
    expect(model).toBeDefined();
    expect(topArea("ilha", model!.defaults)).toBeCloseTo(model!.defaults.length * model!.defaults.depth / 10000);
  });
});
