import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  applyIsDark,
  readStoredTheme,
  resolveIsDark,
  storeTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = resolveIsDark(readStoredTheme());
      setIsDark(next);
      applyIsDark(next);
    };
    sync();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      if (!readStoredTheme()) sync();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) sync();
    };
    media.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function choose(preference: ThemePreference) {
    storeTheme(preference);
    applyIsDark(preference === "dark");
    setIsDark(preference === "dark");
  }

  const options: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
    { value: "light", label: "Claro", icon: Sun },
    { value: "dark", label: "Escuro", icon: Moon },
  ];

  return (
    <div
      role="group"
      aria-label="Modo de cores"
      className={cn("flex shrink-0 items-center gap-0.5 rounded-lg border border-border bg-muted p-0.5", className)}
    >
      {options.map((option) => {
        const active = isDark === (option.value === "dark");
        return (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={active}
            title={option.label === "Claro" ? "Modo claro" : "Modo escuro"}
            onClick={() => choose(option.value)}
            className={cn(
              "h-9 gap-1.5 rounded-md px-2.5 text-xs font-bold text-muted-foreground",
              active && "bg-card text-foreground shadow-sm",
            )}
          >
            <option.icon className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{option.label}</span>
          </Button>
        );
      })}
    </div>
  );
}
