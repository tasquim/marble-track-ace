import { describe, expect, it } from "vitest";
import { dimensionText, quoteDimensions, sinkLayout } from "@/lib/quote-dimensions";
import { QUOTE_MODELS } from "@/lib/quote-pricing";

describe("project dimensions", () => {
  it("uses each model's editable dimensions", () => {
    for (const model of QUOTE_MODELS.filter((m) => ["reta", "L", "canto-reto", "canto-redondo", "caixa", "torre"].includes(m.shape))) {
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
    for (const model of QUOTE_MODELS.filter((m) => m.defaults.sink !== "none")) {
      const layout = sinkLayout(model.shape, model.defaults);
      expect(layout.faucetZ).toBeGreaterThan(0);
      expect(layout.faucetZ).toBeLessThan(layout.cy);
    }
  });
  it("formats metres and centimetres with Brazilian units", () => {
    expect(dimensionText(238)).toBe("2,38 m");
    expect(dimensionText(60)).toBe("60 cm");
  });
  it("annotates the full staircase and a single tread from editable parameters", () => {
    const model = QUOTE_MODELS.find((m) => m.id === "escada-espelhos");
    if (!model) throw new Error("Missing stairs");
    const dims = quoteDimensions(model.shape, { ...model.defaults, steps: 5, height: 18, depth: 30 });
    expect(dims.find((d) => d.id === "height")?.cm).toBe(90);
    expect(dims.find((d) => d.id === "total-depth")?.cm).toBe(150);
    expect(dims.find((d) => d.id === "depth")?.cm).toBe(30);
    expect(dims.find((d) => d.id === "step-height")?.cm).toBe(18);
  });
  it("annotates both side skirts with their editable height", () => {
    const model = QUOTE_MODELS.find((m) => m.id === "bancada-reta");
    if (!model) throw new Error("Missing countertop");
    const dimensions = quoteDimensions(model.shape, { ...model.defaults, sideSkirt: 9 });
    expect(dimensions.filter((d) => d.id.startsWith("side-skirt-")).map((d) => d.cm)).toEqual([9, 9]);
  });
  it("places vertical strip height on the vertical axis, not the floor", () => {
    const model = QUOTE_MODELS.find((m) => m.id === "rodape-reto");
    if (!model) throw new Error("Missing strip");
    const height = quoteDimensions(model.shape, model.defaults).find((d) => d.id === "depth");
    expect(height?.start[1]).toBe(0);
    expect(height?.end[1]).toBe(0.1);
    expect(height?.cm).toBe(10);
  });
  it("shows the real total height on niches and support panels", () => {
    for (const id of ["nicho-reto", "ilha-laterais", "lavatorio-torre", "forno-moldura"]) {
      const model = QUOTE_MODELS.find((m) => m.id === id);
      if (!model) throw new Error("Missing model");
      const height = quoteDimensions(model.shape, { ...model.defaults, height: 95 }).find((d) => d.id === "height");
      expect(height?.cm).toBe(95);
      expect(Math.abs((height?.end[1] ?? 0) - (height?.start[1] ?? 0))).toBeCloseTo(0.95);
    }
  });
});