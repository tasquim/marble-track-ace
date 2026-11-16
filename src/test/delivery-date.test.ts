import { describe, expect, it } from "vitest";
import { deliveryDate } from "@/lib/production";
import { isBrazilianNationalHoliday } from "@/lib/brazilian-holidays";

describe("deliveryDate", () => {
  it("adds 20 business days skipping weekends and Consciência Negra", () => {
    expect(deliveryDate("2026-11-13")).toBe("2026-12-14");
    expect(deliveryDate("2026-11-14")).toBe("2026-12-14");
  });

  it("skips Christmas and New Year when the deadline crosses years", () => {
    expect(deliveryDate("2026-12-15")).toBe("2027-01-14");
  });

  it("skips Good Friday and Tiradentes", () => {
    expect(deliveryDate("2026-03-23")).toBe("2026-04-22");
  });

  it.each(["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"])("recognizes national holiday %s", (day) => {
    expect(isBrazilianNationalHoliday(new Date(`2026-${day}T12:00:00`))).toBe(true);
  });

  it.each(["2026-04-03", "2027-03-26", "2028-04-14"])("recognizes movable Good Friday %s", (day) => {
    expect(isBrazilianNationalHoliday(new Date(`${day}T12:00:00`))).toBe(true);
  });

  it.each(["2026-02-16", "2026-02-17", "2026-06-04", "2026-07-09"])("does not exclude optional or state holiday %s", (day) => {
    expect(isBrazilianNationalHoliday(new Date(`${day}T12:00:00`))).toBe(false);
  });

  it("does not extend the deadline again for a holiday on Sunday", () => {
    expect(deliveryDate("2026-11-13", 1)).toBe("2026-11-16");
  });
});
