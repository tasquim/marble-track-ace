import { Gem } from "lucide-react";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground shadow-sm">
        <Gem className="size-5" strokeWidth={2.3} />
      </span>
      {!compact && (
        <div className="leading-none">
          <span className="block font-display text-lg font-extrabold uppercase text-foreground">Marmoraria</span>
          <span className="mt-1 block text-xs font-bold uppercase text-primary">Forte</span>
        </div>
      )}
    </div>
  );
}