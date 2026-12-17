import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lazy, Suspense, useState, useEffect } from "react";
import { Check, FileCheck, Loader2 } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { readSharedQuote, approveSharedQuote } from "@/lib/shared-quote.functions";
import { canApproveProject } from "@/lib/shared-quote";
import { QUOTE_MODELS } from "@/lib/quote-pricing";
import { uReturnLengths } from "@/lib/quote-pieces";

const Scene = lazy(() => import("@/components/quote-scene"));
const sharedOptions = (token: string) => queryOptions({
  queryKey: ["shared-quote", token], queryFn: () => readSharedQuote({ data: { token } }),
  staleTime: 0, refetchInterval: 30 * 60 * 1000,
});
const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const Route = createFileRoute("/orcamento/$token")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(sharedOptions(params.token)),
  head: () => ({ meta: [
    { title: "Seu orçamento 3D | Marmoraria Forte" },
    { name: "description", content: "Projeto em pedra, medidas e valores do seu orçamento Marmoraria Forte." },
    { property: "og:title", content: "Seu projeto 3D | Marmoraria Forte" },
    { property: "og:description", content: "Confira o projeto, as medidas e o valor do seu orçamento." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex, nofollow, noarchive" }, { name: "referrer", content: "no-referrer" },
  ] }),
  component: CustomerQuote,
  errorComponent: ({ reset }) => <main className="grid min-h-screen place-content-center gap-4 px-5 text-center"><h1 className="text-xl font-bold">Não foi possível carregar o orçamento</h1><Button onClick={reset}>Tentar novamente</Button></main>,
});

function CustomerQuote() {
  const { token } = Route.useParams();
  const { data } = useSuspenseQuery(sharedOptions(token));
  const queryClient = useQueryClient();
  const approve = useServerFn(approveSharedQuote);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [approvedRevision, setApprovedRevision] = useState<string | null>(null);
  useEffect(() => setConfirmed(false), [data?.revision]);
  if (!data) return <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-5 text-center"><BrandMark /><h1 className="text-2xl font-bold">Link indisponível</h1><p className="text-muted-foreground">Este orçamento não foi encontrado ou o link foi desativado. Peça um novo link à Marmoraria Forte.</p></main>;
  const { project } = data;
  const model = QUOTE_MODELS.find((m) => m.id === project.modelId);
  if (!model) return null;
  const approved = Boolean(data.approvedAt || approvedRevision === data.revision);
  async function submit() {
    if (!data || !confirmed) return;
    setBusy(true); setError("");
    try {
      const ok = await approve({ data: { token, revision: data.revision, confirmed: true } });
      if (ok) setApprovedRevision(data.revision);
      else { setError("O orçamento foi atualizado ou o link foi desativado. Confira novamente antes de aprovar."); setConfirmed(false); }
      await queryClient.invalidateQueries({ queryKey: ["shared-quote", token] });
    } catch { setError("Não foi possível registrar sua aprovação. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-background text-foreground">
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8"><BrandMark /><ThemeToggle /></header>
    <section className="border-y border-border">
      <div className="mx-auto max-w-7xl px-5 py-5 sm:px-8"><p className="text-xs font-semibold uppercase text-muted-foreground">Seu orçamento</p><h1 className="mt-1 break-words font-display text-2xl font-bold sm:text-3xl">{model.name}</h1><p className="mt-2 break-words text-muted-foreground">{project.clientName} · {project.materialName}</p></div>
      <div className="h-[440px] w-full bg-quote-stage sm:h-[600px]" data-customer-viewer>
        <ClientOnly fallback={<LoadingScene />}><Suspense fallback={<LoadingScene />}><Scene model={model} params={project.params} photoUrl={data.photoUrl} width={data.width} height={data.height} finish={data.finish} /></Suspense></ClientOnly>
      </div>
    </section>
    <section className="mx-auto grid max-w-7xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div><h2 className="font-display text-xl font-bold">Resumo do projeto</h2><dl className="mt-5 grid grid-cols-2 gap-5 text-sm">
        <Detail title="Pedra" value={project.materialName} /><Detail title="Medidas" value={`${project.params.length} × ${project.params.depth} cm`} />
        <Detail title="Espessura" value={`${project.params.thickness} cm`} /><Detail title="Área em pedra" value={`${project.area.toLocaleString("pt-BR")} m²`} />
        {model.shape === "L" && <Detail title="Retorno" value={`${project.params.returnLength} cm`} />}
        {model.shape === "U" && <><Detail title="Retorno esquerdo" value={`${uReturnLengths(project.params).left} cm`} /><Detail title="Retorno direito" value={`${uReturnLengths(project.params).right} cm`} /></>}
        {model.shape === "acoplada" && <Detail title="Mesa acoplada" value={`${project.params.returnLength} cm`} />}
        {["piano", "piano-duplo", "cascata", "prateleira", "degrau", "degrau-duplo", "acoplada", "gabinete"].includes(model.shape) && <Detail title="Altura" value={`${project.params.height} cm`} />}
        {project.params.sideSkirt > 0 && <Detail title="Saia nas laterais" value={`${project.params.sideSkirt} cm`} />}
        {model.shape === "escada" && <><Detail title="Degraus" value={String(project.params.steps ?? 4)} /><Detail title="Altura por degrau" value={`${project.params.height ?? 17} cm`} /></>}
      </dl>
      <div className="mt-8 border-t border-border pt-5"><h2 className="font-display text-lg font-bold">Composição do valor</h2><div className="mt-4 divide-y divide-border">{project.lines.map((line, i) => <div key={i} className="flex justify-between gap-4 py-3 text-sm"><div><p className="font-medium">{line.label}</p><p className="text-muted-foreground">{line.qty.toLocaleString("pt-BR")} {line.unit} × {money(line.unitPrice)}</p></div><span className="shrink-0 tabular-nums">{money(line.total)}</span></div>)}</div></div>
      <p className="mt-5 text-xs text-muted-foreground">A aparência da pedra pode variar conforme o lote e a tela. As medidas finais devem ser conferidas antes da produção.</p>
      {project.params.sink === "apoio" && <p className="mt-2 text-xs text-muted-foreground">Cuba de apoio ilustrativa, não inclusa no valor.</p>}
      {model.category === "churrasqueira" && <p className="mt-2 text-xs text-muted-foreground">Somente peças em pedra. Equipamento, alvenaria e instalação não inclusos.</p>}
      {model.bathroom && <><p className="mt-2 text-xs text-muted-foreground">Móveis, espelhos, torneiras e acessórios são ilustrativos e não inclusos no valor. Modelos acessíveis exigem avaliação profissional das medidas e instalação.</p><p className="mt-2 text-sm">{project.params.sink === "corrida" ? "Cuba corrida" : `${project.params.sinkCount ?? 1} cuba(s)`}</p></>}
      {model.kitchen && <p className="mt-2 text-xs text-muted-foreground">Armários, alvenaria e equipamentos são ilustrativos e não estão inclusos no valor. Somente as peças de pedra e os serviços descritos na composição são orçados.</p>}
      </div>
      <aside className="lg:border-l lg:border-border lg:pl-8"><p className="text-sm text-muted-foreground">Valor do orçamento</p><p className="mt-2 text-3xl font-bold tabular-nums">{money(project.total)}</p>
        {approved ? <p role="status" className="mt-6 flex items-center gap-2 font-semibold text-primary"><Check /> Aprovação registrada</p> : canApproveProject(project) ? <div className="mt-6 space-y-4"><div className="flex items-start gap-3"><Checkbox id="confirm-project" checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} /><Label htmlFor="confirm-project" className="leading-relaxed">Conferi o projeto, as medidas e o valor e confirmo minha aprovação deste orçamento.</Label></div><Button className="w-full" disabled={!confirmed || busy} onClick={() => void submit()}>{busy ? <Loader2 className="animate-spin" /> : <FileCheck />}{busy ? "Registrando..." : "Aprovar orçamento"}</Button></div> : <p className="mt-6 text-sm text-muted-foreground">Orçamento em elaboração. Aguarde a confirmação dos valores.</p>}
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      </aside>
    </section>
  </main>;
}
function LoadingScene() { return <div className="flex h-full items-center justify-center gap-2 text-muted-foreground"><Loader2 className="size-5 animate-spin" />Carregando projeto 3D...</div>; }
function Detail({ title, value }: { title: string; value: string }) { return <div className="min-w-0"><dt className="text-muted-foreground">{title}</dt><dd className="mt-1 break-words font-medium">{value}</dd></div>; }