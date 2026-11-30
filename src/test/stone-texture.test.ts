import { describe, expect, it } from "vitest";
import { normalizeStoneTexture, STONE_TEXTURE_OPTIONS, stoneTextureLabel } from "@/lib/stone-texture";

describe("stone texture catalog", () => {
  it("offers the four supported stone appearance patterns", () => {
    expect(STONE_TEXTURE_OPTIONS.map((option) => option.value)).toEqual([
      "granito",
      "marmore",
      "quartzo",
      "liso",
    ]);
  });

  it("keeps supported material texture values", () => {
    expect(normalizeStoneTexture("marmore")).toBe("marmore");
    expect(normalizeStoneTexture("quartzo")).toBe("quartzo");
  });

  it("uses granite as a safe fallback for old or unknown values", () => {
    expect(normalizeStoneTexture(undefined)).toBe("granito");
    expect(normalizeStoneTexture("texture-that-does-not-exist")).toBe("granito");
  });

  it("returns the display label for the material selector", () => {
    expect(stoneTextureLabel("marmore")).toContain("Mármore");
    expect(stoneTextureLabel("granito")).toContain("Granito");
  });
});
