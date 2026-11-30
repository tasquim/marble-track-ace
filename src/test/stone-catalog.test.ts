import { describe, expect, it } from "vitest";
import { normalizeStoneType, stonePhotoCredit, stoneTypeLabel, STONE_TYPE_OPTIONS } from "@/lib/stone-catalog";

describe("stone catalog", () => {
  it("separates granite, marble and engineered quartz", () => {
    expect(STONE_TYPE_OPTIONS.map((option) => option.value)).toEqual(["granito", "marmore", "quartzo"]);
  });

  it("normalizes catalog material types and uses a safe fallback", () => {
    expect(normalizeStoneType("quartzo")).toBe("quartzo");
    expect(normalizeStoneType("marmore")).toBe("marmore");
    expect(normalizeStoneType("unknown")).toBe("granito");
    expect(normalizeStoneType(undefined)).toBe("granito");
  });

  it("returns readable type labels", () => {
    expect(stoneTypeLabel("granito")).toBe("Granito");
    expect(stoneTypeLabel("marmore")).toBe("Mármore");
    expect(stoneTypeLabel("quartzo")).toBe("Quartzo");
  });

  it("identifies photo references and shop-uploaded photos", () => {
    expect(stonePhotoCredit("https://ingamarmarmores.com.br/pedras/")).toContain("Ingamar");
    expect(stonePhotoCredit("https://www.dprrevestimentos.com.br/materiais/quartzo")).toContain("DPR");
    expect(stonePhotoCredit("https://www.marmorariasaojose.com.br/preferidos")).toContain("São José");
    expect(stonePhotoCredit("Foto enviada pela marmoraria")).toBe("Foto enviada pela marmoraria");
  });
});
