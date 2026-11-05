import { describe, expect, it } from "vitest";
import { googleMapsAddressLink } from "@/lib/google-maps";

describe("Google Maps address link", () => {
  it("opens the complete customer address in Google Maps", () => {
    const address = "Rua São João, 123 & Centro, São Paulo - SP";
    const link = googleMapsAddressLink(address);
    const url = new URL(link ?? "");
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/search/");
    expect(url.searchParams.get("api")).toBe("1");
    expect(url.searchParams.get("query")).toBe(address);
  });

  it("does not offer a destination when the address is missing", () => {
    expect(googleMapsAddressLink(null)).toBeNull();
    expect(googleMapsAddressLink("   ")).toBeNull();
  });
});