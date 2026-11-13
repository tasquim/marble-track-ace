import { describe, expect, it } from "vitest";
import { deliveryDate } from "@/lib/production";

describe("deliveryDate", () => {
  it("adds 20 business days skipping weekends", () => {
    expect(deliveryDate("2026-11-13")).toBe("2026-12-11"); // Fri -> Fri 4 weeks later
    expect(deliveryDate("2026-11-14")).toBe("2026-12-11"); // Saturday start
  });
});
