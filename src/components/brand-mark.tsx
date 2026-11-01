import logo from "@/assets/marmoraria-forte.jpg.asset.json";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <img
        src={logo.url}
        alt="Logo Marmoraria Forte"
        className="size-16 shrink-0 rounded-xl bg-logo-surface object-contain shadow-lg ring-1 ring-foreground/10 sm:size-24 sm:rounded-2xl"
      />
      {!compact && (
        <div className="leading-none">
          <span className="block font-display text-[11px] font-bold uppercase tracking-[0.3em] text-muted-foreground sm:text-xs">
            Marmoraria
          </span>
          <span className="mt-1 block font-display text-3xl font-extrabold uppercase leading-none tracking-tight text-primary sm:text-5xl">
            Forte
          </span>
          <span className="mt-2 flex items-center gap-1.5">
            <span className="h-1 w-8 rounded-full bg-primary sm:w-12" />
            <span className="h-1 w-2 rounded-full bg-primary/50" />
            <span className="h-1 w-1 rounded-full bg-primary/25" />
          </span>
        </div>
      )}
    </div>
  );
}
