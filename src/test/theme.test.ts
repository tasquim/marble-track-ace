import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { applyIsDark, readStoredTheme, resolveIsDark, storeTheme, THEME_STORAGE_KEY } from "@/lib/theme";

function mockDeviceMode(isDark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: isDark,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

describe("Dark mode choice", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockDeviceMode(false);
  });

  afterEach(() => {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    vi.unstubAllGlobals();
  });

  it("keeps the dark choice even when the device is on light mode", () => {
    storeTheme("dark");
    expect(readStoredTheme()).toBe("dark");
    expect(resolveIsDark(readStoredTheme())).toBe(true);
  });

  it("keeps the light choice even when the device is on dark mode", () => {
    mockDeviceMode(true);
    storeTheme("light");
    expect(resolveIsDark(readStoredTheme())).toBe(false);
  });

  it("follows the device when nobody chose yet", () => {
    expect(readStoredTheme()).toBeNull();
    expect(resolveIsDark(null)).toBe(false);
    mockDeviceMode(true);
    expect(resolveIsDark(null)).toBe(true);
  });

  it("ignores a broken saved value and falls back to the device", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "neon");
    expect(readStoredTheme()).toBeNull();
    expect(resolveIsDark(readStoredTheme())).toBe(false);
  });

  it("paints the page dark and light by toggling the dark class", () => {
    applyIsDark(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe("#121212");
    applyIsDark(false);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe("#fafafa");
  });
});
