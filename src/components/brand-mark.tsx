import logo from "@/assets/marmoraria-forte.jpg.asset.json";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img src={logo.url} alt="Logo Marmoraria Forte" className="size-16 shrink-0 rounded-md bg-logo-surface object-contain ring-1 ring-foreground/10" />
      {!compact && (
        <div className="leading-none">
          <span className="block font-display text-lg font-extrabold uppercase text-foreground">Marmoraria</span>
          <span className="mt-1 block font-display text-lg font-bold uppercase text-primary">Forte</span>
        </div>
      )}
    </div>
  );
}