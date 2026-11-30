import { useMemo, useState } from "react";
import { ArrowRight, Bath, Box, ChefHat, Grid2X2, LayoutTemplate, Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { QUOTE_CATEGORIES, QUOTE_MODELS, type QuoteModel } from "@/lib/quote-pricing";

type Props = {
  onSelect: (model: QuoteModel) => void;
};

function ProjectPreview({ model }: { model: QuoteModel }) {
  const hasSink = model.defaults.sink !== "none";
  const hasCooktop = model.defaults.cooktop !== "none";
  const isCorner = model.shape.startsWith("canto");

  return (
    <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-gradient-to-br from-muted/60 to-background">
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
      <div className="relative h-24 w-40">
        {model.shape === "L" ? (
          <div className="absolute left-5 top-4 h-16 w-28 border-[9px] border-stone-400/90 border-b-0 border-r-0 bg-stone-300/20 shadow-md" />
        ) : model.shape === "U" ? (
          <div className="absolute left-5 top-3 h-16 w-28 border-[9px] border-stone-400/90 border-b-0 bg-stone-300/20 shadow-md" />
        ) : model.shape === "ilha" ? (
          <div className="absolute left-6 top-5 h-14 w-28 -skew-y-6 rounded-sm border-[8px] border-stone-400 bg-stone-300/30 shadow-md" />
        ) : isCorner ? (
          <div className="absolute left-8 top-5 h-16 w-20 rotate-45 rounded-sm border-[8px] border-stone-400 bg-stone-300/30 shadow-md" />
        ) : (
          <div className="absolute left-4 top-8 h-10 w-32 -skew-x-6 rounded-sm border-[8px] border-stone-400 bg-stone-300/30 shadow-md" />
        )}

        {hasSink && (
          <div
            className={`absolute z-10 border-2 border-slate-500/80 bg-slate-300/80 shadow-inner ${model.defaults.sinkShape === "oval" ? "h-5 w-8 rounded-full" : "h-5 w-7 rounded-md"} ${isCorner ? "left-[46%] top-[42%]" : "left-[25%] top-[42%]"}`}
            title="Cuba configurada"
          />
        )}

        {hasCooktop && (
          <div className="absolute left-[58%] top-[34%] z-10 grid h-9 w-10 grid-cols-2 gap-1 rounded border border-slate-500 bg-slate-900 p-1 shadow-md" title="Cooktop configurado">
            {Array.from({ length: 4 }, (_, index) => <span key={index} className="rounded-full border border-slate-400 bg-slate-600" />)}
          </div>
        )}
      </div>
      <span className="absolute bottom-2 left-3 rounded bg-background/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Prévia esquemática</span>
      <span className="absolute right-3 top-2 rounded-full border bg-background/85 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
        {hasCooktop ? "Cuba + cooktop" : hasSink ? (model.defaults.sink === "apoio" ? "Cuba de apoio" : "Com cuba") : "Sem cuba"}
      </span>
    </div>
  );
}

export function QuoteProjectLibrary({ onSelect }: Props) {
  const [category, setCategory] = useState<string>("todos");
  const [search, setSearch] = useState("");
  const models = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    return QUOTE_MODELS.filter((model) =>
      (category === "todos" || model.category === category) &&
      (!term || model.name.toLocaleLowerCase("pt-BR").includes(term) ||
        model.summary.toLocaleLowerCase("pt-BR").includes(term) || model.id.includes(term))
    );
  }, [category, search]);

  const categoryIcon = (id: string) =>
    id === "bancadas" || id === "cozinhas" ? ChefHat :
    id === "lavatorios" ? Bath :
    id === "lavatorios-canto" || id === "passa-pratos" ? LayoutTemplate :
    Grid2X2;

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="relative border-b bg-gradient-to-r from-muted/70 via-card to-card px-5 py-7 sm:px-8">
          <div className="absolute right-8 top-5 hidden opacity-10 sm:block"><Grid2X2 className="size-28" /></div>
          <div className="relative max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs font-semibold text-primary"><Sparkles className="size-3.5" /> CONFIGURADOR DE ORÇAMENTOS</div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Biblioteca de projetos</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Escolha uma família de projeto e selecione um ponto de partida. As medidas, a pedra e os componentes podem ser ajustados no editor.</p>
          </div>
        </div>
        <div className="space-y-4 p-4 sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant={category === "todos" ? "default" : "outline"} onClick={() => setCategory("todos")}>Todos os projetos <span className="ml-1 opacity-70">{QUOTE_MODELS.length}</span></Button>
              {QUOTE_CATEGORIES.map((item) => {
                const Icon = categoryIcon(item.id);
                const count = QUOTE_MODELS.filter((model) => model.category === item.id).length;
                return <Button key={item.id} type="button" size="sm" variant={category === item.id ? "default" : "outline"} onClick={() => setCategory(item.id)}><Icon className="mr-1.5 size-4" />{item.name}<span className="ml-1 opacity-70">{count}</span></Button>;
              })}
            </div>
            <div className="relative w-full lg:max-w-xs"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar por nome ou detalhe..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
          </div>
          <div className="flex items-center justify-between border-b pb-3">
            <div><h3 className="font-semibold">Projetos disponíveis</h3><p className="text-xs text-muted-foreground">{models.length} resultado(s) · {QUOTE_MODELS.length} modelos no catálogo</p></div>
            <span className="text-xs text-muted-foreground">Selecione um cartão para configurar</span>
          </div>
          {models.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {models.map((model) => (
              <button key={model.id} type="button" onClick={() => onSelect(model)} className="group rounded-xl border bg-card p-3 text-left transition hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <ProjectPreview model={model} />
                <div className="flex items-start justify-between gap-3 px-1 pt-3">
                  <div className="min-w-0">
                    <h4 className="font-semibold leading-snug">{model.name}</h4>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">{model.summary}</p>
                    <p className="mt-2 text-xs font-medium text-muted-foreground">{model.defaults.length} × {model.defaults.depth} cm · {model.shape === "reta" ? "Reta" : model.shape === "ilha" ? "Tampo retangular" : model.shape}</p>
                  </div>
                  <span className="mt-0.5 shrink-0 rounded-full border p-2 text-muted-foreground transition group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"><ArrowRight className="size-4" /></span>
                </div>
              </button>
            ))}
          </div> : <div className="rounded-xl border border-dashed p-10 text-center"><Search className="mx-auto mb-2 size-7 text-muted-foreground" /><p className="font-medium">Nenhum projeto encontrado</p><p className="mt-1 text-sm text-muted-foreground">Tente outro termo ou selecione outra categoria.</p></div>}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">O catálogo inclui modelos parametrizados de bancadas, cozinhas, lavatórios, balcões, passa-pratos e penínsulas. A prévia representa o tampo; estruturas verticais, marcenaria e apoios ainda não fazem parte da geometria 3D.</p>
    </div>
  );
}
