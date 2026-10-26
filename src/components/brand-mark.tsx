import logo from "@/assets/marmoraria-forte.jpg.asset.json";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <img
        src={logo.url}
        alt="Logo Marmoraria Forte"
        className="size-14 shrink-0 rounded-lg bg-logo-surface object-contain shadow-md ring-1 ring-foreground/10 sm:size-20 sm:rounded-xl"
      />
      {!compact && (
        <div className="leading-none">
          <span className="block font-display text-xl font-extrabold uppercase tracking-tight text-foreground sm:text-3xl">
            Marmoraria
          </span>
          <span className="mt-0.5 block font-display text-xl font-extrabold uppercase tracking-tight text-primary sm:text-3xl">
            Forte
          </span>
          <span className="mt-1.5 block h-1 w-10 rounded-full bg-primary sm:h-1.5 sm:w-16" />
        </div>
      )}
    </div>
  );
}
