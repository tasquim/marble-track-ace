import { describe, expect, it } from "vitest";
import {
  priceQuote,
  topArea,
  backLength,
  frontLength,
  QUOTE_MODELS,
  type QuoteParams,
} from "@/lib/quote-pricing";

const model = QUOTE_MODELS.find((m) => m.id === "bancada-reta");
if (!model) throw new Error("Modelo de teste indisponível");
const extras = [
  { code: "recorte_cuba", name: "Recorte de cuba", unit: "un", price: 100 },
  { code: "cuba_esculpida", name: "Cuba esculpida", unit: "un", price: 800 },
  { code: "furo_torneira", name: "Furo de torneira", unit: "un", price: 30 },
  { code: "acabamento_45", name: "Acabamento 45°", unit: "ml", price: 50 },
];
const p: QuoteParams = {
  length: 200,
  depth: 60,
  thickness: 2,
  returnLength: 0,
  backsplash: 10,
  skirt: 5,
  sideSkirt: 0,
  sink: "sobrepor",
  faucetHoles: 1,
  miter45: true,
};

describe("priceQuote", () => {
  it("uma bancada em L desconta a sobreposição e conta os dois frontões", () => {
    const dimensions = { ...p, length: 220, returnLength: 160 };
    expect(topArea("L", dimensions)).toBe(1.92);
    expect(backLength("L", dimensions)).toBe(380);
    expect(frontLength("L", dimensions)).toBe(320);
  });
  it("o canto reto usa uma área triangular", () => {
    expect(topArea("canto-reto", { ...p, length: 60, depth: 60 })).toBe(0.18);
  });
  it("o canto arredondado usa um quarto de elipse", () => {
    expect(topArea("canto-redondo", { ...p, length: 60, depth: 60 })).toBeCloseTo(0.282743, 6);
    expect(frontLength("canto-redondo", { ...p, length: 60, depth: 60 })).toBeCloseTo(94.24778, 5);
  });
  it("soma tampo, frontão e saia em m² vezes o preço da pedra", () => {
    const r = priceQuote(
      model,
      { ...p, sink: "none", faucetHoles: 0, miter45: false },
      500,
      extras,
    );
    expect(r.area).toBe(1.5); // 1.2 + 0.2 + 0.1
    expect(r.total).toBe(750);
  });
  it("cobra recorte, furo e 45° por metro linear", () => {
    const r = priceQuote(model, p, 500, extras);
    expect(r.total).toBe(750 + 100 + 30 + 100);
  });
  it("cuba esculpida usa o preço próprio", () => {
    const r = priceQuote(
      model,
      { ...p, sink: "esculpida", faucetHoles: 0, miter45: false },
      0,
      extras,
    );
    expect(r.total).toBe(800);
  });
  it("cobra a saia lateral nos dois lados do tampo reto", () => {
    const r = priceQuote(model, { ...p, depth: 50, sideSkirt: 10, sink: "none", faucetHoles: 0, miter45: false }, 500, extras);
    expect(r.lines.find((line) => line.label === "Saia lateral")).toMatchObject({ qty: 0.1, unit: "m²", unitPrice: 500, total: 50 });
    expect(r.area).toBe(1.4);
    expect(r.total).toBe(700);
  });
  it("usa o retorno inteiro e a profundidade nas laterais da bancada em L", () => {
    const lModel = QUOTE_MODELS.find((m) => m.id === "bancada-l");
    if (!lModel) throw new Error("Modelo em L indisponível");
    const r = priceQuote(lModel, { ...p, length: 220, returnLength: 160, depth: 60, sideSkirt: 10, sink: "none", faucetHoles: 0, miter45: false }, 500, extras);
    expect(r.lines.find((line) => line.label === "Saia lateral")).toMatchObject({ qty: 0.22, total: 110 });
  });
  it("inclui os dois lados no acabamento 45° somente quando a saia lateral existe", () => {
    const params = { ...p, depth: 50, sink: "none" as const, faucetHoles: 0, miter45: true };
    const without = priceQuote(model, { ...params, sideSkirt: 0 }, 500, extras);
    const withSides = priceQuote(model, { ...params, sideSkirt: 10 }, 500, extras);
    expect(withSides.total - without.total).toBe(100); // 0,1 m² de pedra + 1 ml de 45°
  });
});
