import { describe, expect, it } from "vitest";
import { photoValidation, stoneReference, stoneScale, SURFACE_FINISHES } from "@/lib/stone-library";
import { readFileSync } from "node:fs";

describe("Stone photographs", () => {
  it("uses real São Gabriel and Ubatuba references, not predefined colors", () => {
    expect(stoneReference("Preto São Gabriel Escovado")?.id).toBe("preto-sao-gabriel");
    expect(stoneReference("Verde Ubatuba")?.url).toContain("/__l5e/assets-v1/");
    expect(stoneReference("Material desconhecido")).toBeUndefined();
  });
  it("respects an explicitly removed reference", () => {
    expect(stoneReference("Verde Ubatuba", "none")).toBeUndefined();
  });
  it("converts photographed dimensions to physical meters without stretching with project size", () => {
    expect(stoneScale(300, 200)).toEqual({ width: 3, height: 2 });
    expect(stoneScale(60, 60)).toEqual({ width: 0.6, height: 0.6 });
  });
  it("keeps the brushed finish less reflective than polished", () => {
    const polished = SURFACE_FINISHES.find((f) => f.id === "polido");
    const brushed = SURFACE_FINISHES.find((f) => f.id === "escovado");
    expect(brushed?.roughness).toBeGreaterThan(polished?.roughness ?? 1);
  });
  it("accepts photos only and caps uploads at 10 MB", () => {
    expect(photoValidation({ type: "image/jpeg", size: 10 * 1024 * 1024 })).toBeNull();
    expect(photoValidation({ type: "image/png", size: 10 * 1024 * 1024 + 1 })).not.toBeNull();
    expect(photoValidation({ type: "image/svg+xml", size: 100 })).not.toBeNull();
  });
  it("restricts photo reads to managers", () => {
    const sql = readFileSync("drizzle/migrations/0017_material_slab_photos.sql", "utf8");
    expect(sql.match(/CREATE POLICY "Managers read slab photos"[^;]+;/)?.[0]).toContain("FOR SELECT TO authenticated USING (bucket_id = 'material-slabs' AND public.has_role(auth.uid(), 'manager'))");
  });
  it("restricts photo uploads to managers", () => {
    const sql = readFileSync("drizzle/migrations/0017_material_slab_photos.sql", "utf8");
    expect(sql.match(/CREATE POLICY "Managers upload slab photos"[^;]+;/)?.[0]).toContain("FOR INSERT TO authenticated WITH CHECK (bucket_id = 'material-slabs' AND public.has_role(auth.uid(), 'manager'))");
  });
});