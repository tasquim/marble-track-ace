export const THEME_STORAGE_KEY = "marmoraria-forte-theme";

export type ThemePreference = "light" | "dark";

const THEME_COLOR = { light: "#fafafa", dark: "#121212" } as const;

/** True when the phone or computer itself is set to dark mode. */
export function prefersDarkSystem() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** The choice saved on this device, or null when nobody chose yet. */
export function readStoredTheme(): ThemePreference | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(THEME_STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

/** A choice made here always wins; without one, follow the device setting. */
export function resolveIsDark(preference: ThemePreference | null): boolean {
  return preference ? preference === "dark" : prefersDarkSystem();
}

/** Paint every page in one mode and keep the browser bar in sync. */
export function applyIsDark(isDark: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = isDark ? THEME_COLOR.dark : THEME_COLOR.light;
}

/** Remember the choice on this device so the next opening is the same. */
export function storeTheme(preference: ThemePreference) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE_KEY, preference);
}

/** Runs before the page is painted, so the mode never flashes white. */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var v=localStorage.getItem(k);var d=v==="dark"||(v!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
