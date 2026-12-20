import { useState } from "react";
import { ArrowLeft, ArrowRight, Box, ChevronRight, LayoutGrid, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QUOTE_CATEGORIES, QUOTE_MODELS, type QuoteModel } from "@/lib/quote-pricing";
import { QuoteModelPreview } from "@/components/quote-model-preview";

// Navigation grouping leaves persisted model categories unchanged.
const galleryCategory = (id: string) =>
  id.startsWith("lavatorios") || id === "bancadas-coletivas" ? "lavatorios" : id;
const galleryCategories = QUOTE_CATEGORIES.filter((c) => galleryCategory(c.id) === c.id);

export function QuoteGallery({
  category,
  onCategory,
  onChoose,
  onBack,
}: {
  category: string;
  onCategory: (id: string) => void;
  onChoose: (model: QuoteModel) => void;
  onBack: () => void;
}) {
  const [search, setSearch] = useState("");
  const activeCategory = galleryCategory(category);
  const selected = galleryCategories.find((c) => c.id === activeCategory);
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const models = QUOTE_MODELS.filter(
    (m) =>
      (activeCategory === "all" || galleryCategory(m.category) === activeCategory) &&
      normalize(
        `${m.name} ${QUOTE_CATEGORIES.find((c) => c.id === m.category)?.name ?? ""}`,
      ).includes(normalize(search)),
  );
  const categories = category === "all" && !search.trim();
  return (
    <section className="quote-workspace space-y-6 py-5">
      <nav
        aria-label="Navegação dos orçamentos"
        className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground"
      >
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft />
          Orçamentos
        </Button>
        <ChevronRight className="size-3 shrink-0" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onCategory("all");
            setSearch("");
          }}
        >
          Projetos prontos
        </Button>
        {selected && (
          <>
            <ChevronRight className="size-3 shrink-0" />
            <span className="truncate text-foreground">{selected.name}</span>
          </>
        )}
      </nav>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Marmoraria Forte / Projetos
          </p>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            {selected?.name ?? "Projetos prontos"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {categories
              ? `${galleryCategories.length} categorias · ${QUOTE_MODELS.length} modelos`
              : `${models.length} modelos`}
          </p>
          {["bancadas", "lavatorios", "balcoes"].includes(activeCategory) && <p className="mt-2 text-sm text-muted-foreground">Projetos de pedra com ambientes ilustrativos. Móveis, espelhos e acessórios não entram no orçamento.</p>}
        </div>
        <Box className="hidden size-9 text-primary sm:block" />
      </header>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:border-r lg:border-border lg:pr-5">
          <div className="lg:hidden">
            <Select value={activeCategory} onValueChange={onCategory}>
              <SelectTrigger aria-label="Categoria do projeto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {galleryCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <nav aria-label="Categorias de projetos" className="hidden space-y-1 lg:block">
            <Button
              variant={category === "all" ? "secondary" : "ghost"}
              className="mb-3 w-full justify-start"
              onClick={() => {
                onCategory("all");
                setSearch("");
              }}
            >
              <LayoutGrid />
              Todas as categorias
            </Button>
            {galleryCategories.map((c) => (
              <Button
                key={c.id}
                variant={activeCategory === c.id ? "secondary" : "ghost"}
                className="h-auto min-h-9 w-full justify-between gap-2 px-3 py-2 text-left text-xs whitespace-normal"
                onClick={() => {
                  onCategory(c.id);
                  setSearch("");
                }}
              >
                <span className="min-w-0">{c.name}</span>
                <span className="shrink-0 text-muted-foreground">
                  {QUOTE_MODELS.filter((m) => galleryCategory(m.category) === c.id).length}
                </span>
              </Button>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 space-y-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
            <Input
              aria-label="Buscar projetos"
              placeholder="Buscar projeto ou categoria"
              className="h-10 bg-card pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
            {categories
              ? galleryCategories.map((c) => {
                  const group = QUOTE_MODELS.filter((m) => galleryCategory(m.category) === c.id);
                  const representative = group[0];
                  if (!representative) return null;
                  return (
                    <Button
                      key={c.id}
                      variant="outline"
                      aria-label={`${c.name} ${group.length} modelos`}
                      className="quote-project-tile group"
                      onClick={() => onCategory(c.id)}
                    >
                      <div className="quote-preview-stage">
                        <QuoteModelPreview model={representative} />
                      </div>
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                        <div className="min-w-0">
                          <span className="block font-semibold">{c.name}</span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {group.length} modelos
                          </span>
                        </div>
                        <ArrowRight className="text-muted-foreground transition-transform group-hover:translate-x-1" />
                      </div>
                    </Button>
                  );
                })
              : models.map((m) => (
                  <Button
                    key={m.id}
                    variant="outline"
                    aria-label={m.name}
                    className="quote-project-tile group"
                    onClick={() => onChoose(m)}
                  >
                    <div className="quote-preview-stage">
                      <QuoteModelPreview model={m} />
                    </div>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                      <div className="min-w-0">
                        <span className="block font-semibold">{m.name}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {m.defaults.length} × {m.defaults.depth} cm
                          {m.shape === "escada" ? ` · ${m.defaults.steps} degraus` : ""}
                        </span>
                      </div>
                      <ArrowRight className="text-muted-foreground transition-transform group-hover:translate-x-1" />
                    </div>
                  </Button>
                ))}
          </div>
          {!categories && models.length === 0 && (
            <p className="py-16 text-center text-muted-foreground">Nenhum projeto encontrado.</p>
          )}
        </div>
      </div>
    </section>
  );
}
