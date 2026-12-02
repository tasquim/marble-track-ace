import { describe, expect, it } from "vitest";
import { dimensionText, quoteDimensions, sinkLayout } from "@/lib/quote-dimensions";
import { QUOTE_MODELS } from "@/lib/quote-pricing";

describe("project dimensions", () => {
  it("uses each model's editable dimensions", () => {
    for (const model of QUOTE_MODELS) {
      const params = { ...model.defaults, length: 238, depth: 60, backsplash: 12, skirt: 8, thickness: 3 };
      const dimensions = quoteDimensions(model.shape, params);
      expect(dimensions.find((d) => d.id === "length")?.cm).toBe(238);
      expect(dimensions.find((d) => d.id === "depth")?.cm).toBe(60);
      expect(dimensions.find((d) => d.id === "backsplash")?.cm).toBe(12);
      expect(dimensions.find((d) => d.id === "skirt")?.cm).toBe(8);
      expect(dimensions.find((d) => d.id === "thickness")?.cm).toBe(3);
    }
  });
  it("distinguishes inner return from total return like the reference", () => {
    const model = QUOTE_MODELS.find((m) => m.shape === "L");
    if (!model) throw new Error("Missing L model");
    const dimensions = quoteDimensions("L", { ...model.defaults, returnLength: 214, depth: 60 });
    expect(dimensions.find((d) => d.id === "return-inner")?.cm).toBeCloseTo(154);
    expect(dimensions.find((d) => d.id === "return-total")?.cm).toBe(214);
  });
  it("omits absent skirts and backsplashes", () => {
    const model = QUOTE_MODELS[0];
    if (!model) throw new Error("Missing model");
    expect(quoteDimensions(model.shape, { ...model.defaults, backsplash: 0, skirt: 0 }).map((d) => d.id)).toEqual(["length", "depth", "thickness"]);
  });
  it("keeps faucet locations behind the basin in every shape", () => {
    for (const model of QUOTE_MODELS) {
      const layout = sinkLayout(model.shape, model.defaults);
      expect(layout.faucetZ).toBeGreaterThan(0);
      expect(layout.faucetZ).toBeLessThan(layout.cy);
    }
  });
  it("formats metres and centimetres with Brazilian units", () => {
    expect(dimensionText(238)).toBe("2,38 m");
    expect(dimensionText(60)).toBe("60 cm");
  });
});