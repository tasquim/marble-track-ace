import { describe, expect, it } from "vitest";
import { ExtrudeGeometry, Shape } from "three";
import { normalizeCountertopTextureUvs } from "@/lib/quote-geometry";

describe("normalizeCountertopTextureUvs", () => {
  it("maps the entire extruded countertop plan to the complete stone image", () => {
    const shape = new Shape();
    shape.moveTo(-1, -0.5);
    shape.lineTo(1, -0.5);
    shape.lineTo(1, 0.5);
    shape.lineTo(-1, 0.5);
    shape.closePath();

    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.02,
      bevelEnabled: false,
      steps: 1,
    });

    try {
      normalizeCountertopTextureUvs(geometry);

      const positions = geometry.getAttribute("position");
      const uvs = geometry.getAttribute("uv");
      const uValues = Array.from({ length: uvs.count }, (_, index) => uvs.getX(index));
      const vValues = Array.from({ length: uvs.count }, (_, index) => uvs.getY(index));

      expect(uvs.count).toBe(positions.count);
      expect(Math.min(...uValues)).toBeCloseTo(0, 5);
      expect(Math.max(...uValues)).toBeCloseTo(1, 5);
      expect(Math.min(...vValues)).toBeCloseTo(0, 5);
      expect(Math.max(...vValues)).toBeCloseTo(1, 5);
    } finally {
      geometry.dispose();
    }
  });

  it("rejects geometry that cannot receive UV coordinates", () => {
    expect(() => normalizeCountertopTextureUvs(new (class extends (Object as new () => never) {})() as never))
      .toThrow();
  });
});
