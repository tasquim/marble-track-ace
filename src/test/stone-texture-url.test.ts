import { describe, expect, it } from "vitest";
import { isAllowedStoneTextureUrl } from "@/lib/stone-texture-url";

describe("stone texture URL validation", () => {
  it("allows the image hosts used by the seeded Brazilian stone catalogue", () => {
    expect(isAllowedStoneTextureUrl("https://static.wixstatic.com/media/stone.jpg")).toBe(true);
    expect(isAllowedStoneTextureUrl("https://www.marmorariasaojose.com.br/preferidos")).toBe(true);
    expect(isAllowedStoneTextureUrl("https://ingamarmarmores.com.br/assets/stone.webp")).toBe(true);
    expect(isAllowedStoneTextureUrl("https://www.dprrevestimentos.com.br/materiais/stone.webp")).toBe(true);
  });

  it("allows images stored in this app's configured Supabase project", () => {
    expect(isAllowedStoneTextureUrl(
      "https://cfspuqbmphuhdpdfzqzr.supabase.co/storage/v1/object/public/stone-material-photos/stone.webp",
      "cfspuqbmphuhdpdfzqzr.supabase.co",
    )).toBe(true);
  });

  it("rejects insecure, unknown, credentialed and non-standard-port URLs", () => {
    expect(isAllowedStoneTextureUrl("http://ingamarmarmores.com.br/stone.jpg")).toBe(false);
    expect(isAllowedStoneTextureUrl("https://example.com/stone.jpg")).toBe(false);
    expect(isAllowedStoneTextureUrl("https://user:pass@ingamarmarmores.com.br/stone.jpg")).toBe(false);
    expect(isAllowedStoneTextureUrl("https://ingamarmarmores.com.br:8443/stone.jpg")).toBe(false);
    expect(isAllowedStoneTextureUrl("file:///etc/passwd")).toBe(false);
  });

  it("does not allow an unrelated Supabase project hostname", () => {
    expect(isAllowedStoneTextureUrl(
      "https://another-project.supabase.co/storage/v1/object/public/stone.webp",
      "cfspuqbmphuhdpdfzqzr.supabase.co",
    )).toBe(false);
  });
});
