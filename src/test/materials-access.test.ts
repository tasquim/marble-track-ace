import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync("drizzle/migrations/0003_add_production_materials.sql", "utf8");

describe("Materials access rules", () => {
  it("restricts adding materials to authenticated managers", () => {
    const policy = migration.match(/CREATE POLICY "Managers add materials"[^;]+;/)?.[0];
    expect(policy).toContain("FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'manager'))");
  });
  it("restricts editing materials to authenticated managers", () => {
    const policy = migration.match(/CREATE POLICY "Managers edit materials"[^;]+;/)?.[0];
    expect(policy).toContain("FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'manager')) WITH CHECK (public.has_role(auth.uid(), 'manager'))");
  });
  it("public production includes material name but no customer address or payment fields", () => {
    const projection = migration.match(/RETURNS TABLE\(([^)]+)\)/)?.[1];
    expect(projection).toBeDefined();
    const columns = projection?.split(",").map((column) => column.trim().split(" ")[0]);
    expect(columns).toEqual(["id", "client_name", "work_order", "description", "seller", "start_date", "due_date", "stage", "updated_at", "material_name"]);
  });
  it("uses a shared material reference so catalog edits appear on existing productions", () => {
    expect(migration).toContain("ADD COLUMN material_id uuid REFERENCES public.materials(id)");
    expect(migration).toContain("LEFT JOIN public.materials m ON m.id = j.material_id");
  });
});