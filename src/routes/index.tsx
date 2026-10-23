import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { addWeeks, endOfWeek, format, startOfWeek, subWeeks } from "date-fns";
import { AlertTriangle, Camera, CalendarDays, ChevronLeft, ChevronRight, FileText, Gem, Search, ShieldCheck } from "lucide-react";

import { toast } from "sonner";
import { WorkOrderPhotoDialog } from "@/components/work-order-photo";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { listPublicProduction } from "@/lib/public-production.functions";
import { dateFromIso, isOverdue, isStillOpen, STAGES, STAGE_BADGE, STAGE_LABELS, STAGE_ON_DARK, type ProductionStage, type PublicJob } from "@/lib/production";

export const Route = createFileRoute("/")({
  loader: () => listPublicProduction(),
  head: () => ({
    meta: [
      { title: "Agenda de Produção | Marmoraria Forte" },
      { name: "description", content: "Acompanhe a agenda semanal e o andamento das produções da Marmoraria Forte." },
      { property: "og:title", content: "Agenda de Produção | Marmoraria Forte" },
      { property: "og:description", content: "Acompanhe prazos e etapas das produções da Marmoraria Forte." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PublicAgenda,
});
type StageFilter = ProductionStage | "todas" | "atrasadas";

function PublicAgenda() {
  const initialJobs = Route.useLoaderData();
  const [jobs, setJobs] = useState<PublicJob[]>(initialJobs);
  const [week, setWeek] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState<StageFilter>("todas");
  const [photoJob, setPhotoJob] = useState<PublicJob | null>(null);

  useEffect(() => {
    async function refresh() {
      const { data } = await supabase.rpc("list_public_production_jobs_with_material");
      if (data) setJobs(data);
    }
    const interval = window.setInterval(() => { void refresh(); }, 15000);
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", onFocus); };
  }, []);

  const weekEnd = endOfWeek(week, { weekStartsOn: 1 });
  const weekJobs = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    return jobs.filter((job) => {
      const due = dateFromIso(job.due_date);
      const inWeek = due >= week && due <= weekEnd;
      const carriedOver = due < week && isStillOpen(job);
      const matchesSearch = !term || `${job.client_name} ${job.work_order} ${job.description} ${job.material_name ?? ""}`.toLocaleLowerCase("pt-BR").includes(term);
      return (inWeek || carriedOver) && matchesSearch;
    }).sort((a, b) => a.due_date.localeCompare(b.due_date) || a.work_order.localeCompare(b.work_order, "pt-BR", { numeric: true }));
  }, [jobs, search, week, weekEnd]);
  const filtered = weekJobs.filter((job) => stage === "todas" || (stage === "atrasadas" ? isOverdue(job) : job.stage === stage));

  const overdueJobs = jobs.filter(isOverdue).sort((a, b) => a.due_date.localeCompare(b.due_date));
  const overdueCount = overdueJobs.length;
  const activeCount = jobs.filter(isStillOpen).length;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 sm:px-7">
          <BrandMark />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/auth"><ShieldCheck /> Gestores</Link></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-7 sm:px-7 sm:py-10">
        <div className="flex flex-col justify-between gap-6 border-b border-border pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-primary"><CalendarDays className="size-4" /> Agenda de produção</p>
            <h1 className="font-display text-2xl font-extrabold text-foreground sm:text-4xl">Semana de {format(week, "dd/MM")} a {format(weekEnd, "dd/MM")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">Atualização ao vivo do andamento da produção.</p>
          </div>
          <div className="flex gap-6">
            <div><strong className="block font-display text-2xl text-foreground">{activeCount}</strong><span className="text-xs font-semibold uppercase text-muted-foreground">Em andamento</span></div>
            <div><strong className="block font-display text-2xl text-destructive">{overdueCount}</strong><span className="text-xs font-semibold uppercase text-muted-foreground">Atrasados</span></div>
          </div>
        </div>

        <div className="my-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:flex">
            <Button size="icon" variant="outline" aria-label="Semana anterior" title="Semana anterior" onClick={() => setWeek((value) => subWeeks(value, 1))}><ChevronLeft /></Button>
            <Button variant="outline" onClick={() => setWeek(startOfWeek(new Date(), { weekStartsOn: 1 }))}>Esta semana</Button>
            <Button size="icon" variant="outline" aria-label="Próxima semana" title="Próxima semana" onClick={() => setWeek((value) => addWeeks(value, 1))}><ChevronRight /></Button>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar cliente, OS ou serviço" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label="Filtro rápido por setor">
          {([
            { value: "todas", label: "Todas", count: weekJobs.length, cls: "border-border bg-card text-foreground" },
            { value: "atrasadas", label: "Atrasadas", count: weekJobs.filter(isOverdue).length, cls: "border-destructive/40 bg-destructive/10 text-destructive" },
            ...STAGES.map((item) => ({ value: item.value, label: item.label, count: weekJobs.filter((job) => job.stage === item.value).length, cls: STAGE_BADGE[item.value] })),
          ] as { value: StageFilter; label: string; count: number; cls: string }[]).map((chip) => (
            <button key={chip.value} type="button" aria-pressed={stage === chip.value} onClick={() => setStage(chip.value)} className={cn("flex h-11 min-w-0 items-center justify-between gap-1.5 rounded-md border-2 px-3 text-sm font-bold transition sm:justify-start sm:px-4 sm:text-base", chip.cls, stage === chip.value ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : "opacity-80")}>
              <span className="flex min-w-0 items-center gap-1.5">{chip.value === "atrasadas" && <AlertTriangle className="size-4 shrink-0" />}<span className="truncate">{chip.label}</span></span><span className="shrink-0 rounded bg-background/70 px-1.5 text-sm">{chip.count}</span>
            </button>
          ))}
        </div>

        <section className="border border-border bg-card" aria-label="Agenda semanal">
          <ul className="divide-y divide-border lg:hidden">
            {filtered.map((job) => {
              const hasPhoto = Boolean(job.photo_url || job.photo_back_url);
              return (
              <li key={job.id} onClick={() => hasPhoto && setPhotoJob(job)} className={cn(hasPhoto && "cursor-pointer active:bg-muted", isOverdue(job) && "bg-destructive/5")}>
                <div className="flex items-center gap-2 bg-foreground px-4 py-2.5 text-background">
                  <Gem className="size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-display text-sm font-bold uppercase tracking-wide">{job.material_name || "Material não definido"}</span>
                  <span className={cn("shrink-0 border px-2 py-1 text-xs font-bold", STAGE_BADGE[job.stage])}>{STAGE_LABELS[job.stage]}</span>
                </div>
                <div className="p-4">
                  <span className={cn("flex min-w-0 items-center gap-2 text-sm font-bold", isOverdue(job) && "text-destructive")}>
                    {isOverdue(job) && <AlertTriangle className="size-4 shrink-0" aria-label="Atrasado" />}
                    <span className="truncate">Entrega {format(dateFromIso(job.due_date), "dd/MM/yyyy")}</span>
                  </span>
                  <p className="mt-2 truncate text-base font-bold">{job.client_name}</p>
                  <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{job.description}</p>
                  <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <div className="flex gap-1"><dt className="font-semibold uppercase">OS</dt><dd className="font-mono">{job.work_order}</dd></div>
                    <div className="flex gap-1"><dt className="font-semibold uppercase">Início</dt><dd>{format(dateFromIso(job.start_date), "dd/MM/yyyy")}</dd></div>
                  </dl>
                  {hasPhoto && (
                    <Button size="lg" className="mt-3 w-full" onClick={(event) => { event.stopPropagation(); setPhotoJob(job); }}>
                      <FileText /> Ver Foto da OS{job.photo_url && job.photo_back_url ? " (Frente / Verso)" : ""}
                    </Button>
                  )}
                  {!hasPhoto && <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Camera className="size-3.5" /> Foto da OS ainda não anexada</p>}
                </div>
              </li>
              );
            })}
            {filtered.length === 0 && <li className="px-4 py-16 text-center text-muted-foreground">{search || stage !== "todas" ? "Nenhum serviço encontrado com esses filtros." : "Nenhuma entrega prevista nesta semana."}</li>}
          </ul>

          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full min-w-[950px] border-collapse text-left text-sm">
              <thead className="bg-muted text-xs font-bold uppercase text-muted-foreground"><tr>
                {["Entrega", "Cliente", "OS", "O que é", "Material", "Início", "Etapa"].map((label) => <th key={label} scope="col" className="whitespace-nowrap border-b border-border px-4 py-4">{label}</th>)}
              </tr></thead>
              <tbody>
                {filtered.map((job) => <tr key={job.id} onClick={() => (job.photo_url || job.photo_back_url) && setPhotoJob(job)} className={cn((job.photo_url || job.photo_back_url) && "cursor-pointer", "border-b border-border last:border-b-0 hover:bg-muted/60", isOverdue(job) && "bg-destructive/5")}>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold"><span className={cn("flex items-center gap-2", isOverdue(job) && "text-destructive")}>{isOverdue(job) && <AlertTriangle className="size-4" aria-label="Atrasado" />}{format(dateFromIso(job.due_date), "dd/MM/yyyy")}</span></td>
                  <td className="max-w-60 px-4 py-4 font-bold">{job.client_name}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-mono"><span className="flex items-center gap-2">{job.work_order}{(job.photo_url || job.photo_back_url) && <Camera className="size-4 text-primary" aria-label="Ver foto da OS" />}</span></td>
                  <td className="min-w-48 max-w-80 px-4 py-4 text-muted-foreground">{job.description}</td>
                  <td className="min-w-40 max-w-64 px-4 py-4">{job.material_name || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">{format(dateFromIso(job.start_date), "dd/MM/yyyy")}</td>
                  <td className="whitespace-nowrap px-4 py-4"><span className={cn("border px-2 py-1 text-xs font-bold", STAGE_BADGE[job.stage])}>{STAGE_LABELS[job.stage]}</span></td>
                </tr>)}
                {filtered.length === 0 && <tr><td colSpan={7} className="px-4 py-16 text-center text-muted-foreground">{search || stage !== "todas" ? "Nenhum serviço encontrado com esses filtros." : "Nenhuma entrega prevista nesta semana."}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <WorkOrderPhotoDialog open={photoJob !== null} front={photoJob?.photo_url ?? null} back={photoJob?.photo_back_url ?? null} summary={photoJob?.photo_summary ?? null} title={photoJob ? `OS ${photoJob.work_order} — ${photoJob.client_name}` : ""} onClose={() => setPhotoJob(null)} />
        {overdueJobs.length > 0 && (
          <div className="fixed inset-x-0 bottom-0 z-40 flex h-8 items-stretch overflow-hidden border-t-2 border-destructive bg-alert-strip text-alert-strip-foreground shadow-lg sm:h-11" role="marquee" aria-label="Alerta de serviços atrasados">
            <div className="flex shrink-0 items-center gap-1.5 bg-destructive px-2 font-display text-[11px] font-extrabold uppercase text-destructive-foreground sm:gap-2 sm:px-5 sm:text-base">
              <span className="size-1.5 animate-pulse rounded-full bg-destructive-foreground sm:size-2" /> Urgente
            </div>
            <div className="relative min-w-0 flex-1 overflow-hidden">
              <div className="animate-ticker flex h-full w-max items-center whitespace-nowrap text-xs font-bold hover:[animation-play-state:paused] active:[animation-play-state:paused] sm:text-sm">
                {[0, 1].map((copy) => (
                  <span key={copy} className="flex h-full items-center" aria-hidden={copy === 1}>
                    {overdueJobs.map((job) => (
                      <button key={job.id} type="button" tabIndex={copy === 1 ? -1 : 0} onClick={() => (job.photo_url || job.photo_back_url) ? setPhotoJob(job) : toast.info(`OS ${job.work_order}: a foto da folha ainda não foi anexada.`)} className="flex h-full items-center gap-1.5 px-3 underline-offset-4 hover:bg-alert-strip-foreground/10 hover:underline active:bg-alert-strip-foreground/20 sm:gap-2 sm:px-6">
                        <AlertTriangle className={cn("size-3.5 shrink-0 sm:size-4", STAGE_ON_DARK[job.stage] ?? "text-primary")} />
                        ATRASADO: {job.client_name.toUpperCase()} · OS {job.work_order}{job.material_name ? ` · ${job.material_name}` : ""} · entrega era {format(dateFromIso(job.due_date), "dd/MM")} · <span className={cn("font-extrabold", STAGE_ON_DARK[job.stage] ?? "text-primary")}>{STAGE_LABELS[job.stage]}</span>
                        {(job.photo_url || job.photo_back_url) && <Camera className="size-3.5 shrink-0 text-primary sm:size-4" aria-label="Ver OS" />}
                      </button>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
        <footer className="mb-12 mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /> Dados de endereço e pagamento são visíveis somente para gestores.</span>
          <Link to="/auth" className="flex items-center gap-1.5 hover:text-foreground"><ShieldCheck className="size-3.5" /> Acesso de gestores</Link>
        </footer>
      </main>
    </div>
  );
}

