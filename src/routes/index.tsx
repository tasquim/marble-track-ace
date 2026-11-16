import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { MonthCalendar } from "@/components/month-calendar";
import { MonthlyHighlight } from "@/components/monthly-highlight";
import {
  AlertTriangle,
  Camera,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Gem,
  MessageCircle,
  Search,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";

import { WorkOrderPhotoDialog } from "@/components/work-order-photo";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { productionSummary, summaryWhatsAppLink, type SummaryPeriod } from "@/lib/daily-summary";
import { listPublicProduction } from "@/lib/public-production.functions";
import {
  dateFromIso,
  isoDate,
  isOverdue,
  isStillOpen,
  materialNameOf,
  overdueDays,
  stageTimeRows,
  stageWorkerRows,
  stageCounts,
  STAGES,
  STAGE_BADGE,
  STAGE_CHIP,
  STAGE_LABELS,
  type ProductionStage,
  type PublicJob,
} from "@/lib/production";

export const Route = createFileRoute("/")({
  loader: async () => ({
    jobs: await listPublicProduction(),
  }),
  head: () => ({
    meta: [
      { title: "Agenda de Produção | Marmoraria Forte" },
      {
        name: "description",
        content: "Acompanhe a agenda semanal e o andamento das produções da Marmoraria Forte.",
      },
      { property: "og:title", content: "Agenda de Produção | Marmoraria Forte" },
      {
        property: "og:description",
        content: "Acompanhe prazos e etapas das produções da Marmoraria Forte.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PublicAgenda,
});

type StageFilter = ProductionStage | "todas" | "atrasadas";

function PublicAgenda() {
  const initial = Route.useLoaderData();
  const [allJobs, setJobs] = useState<PublicJob[]>(initial.jobs);
  const [kind, setKind] = useState<"obra" | "rapido">("obra");
  const jobs = useMemo<PublicJob[]>(
    () =>
      allJobs.filter(
        (job) => (job.job_kind === "rapido" ? "rapido" : "obra") === kind,
      ),
    [allJobs, kind],
  );
  const rapidCount = allJobs.filter((job) => job.job_kind === "rapido" && isStillOpen(job)).length;
  const [week, setWeek] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [view, setView] = useState<"lista" | "calendario">("lista");
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState<StageFilter>("todas");
  const [photoJob, setPhotoJob] = useState<PublicJob | null>(null);
  const [detailJob, setDetailJob] = useState<PublicJob | null>(null);
  // null until the first client-side refresh: rendering new Date() during SSR
  // would hydrate-mismatch because server and browser time zones differ.
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryPeriod, setSummaryPeriod] = useState<SummaryPeriod>("diario");
  const [summaryDate, setSummaryDate] = useState("");
  const summary = productionSummary(jobs, kind, summaryDate ? dateFromIso(summaryDate) : new Date(), summaryPeriod);
  const [summaryDrafts, setSummaryDrafts] = useState<Record<string, string>>({});
  const summaryKey = `${kind}:${summaryPeriod}:${summary.rangeLabel}`;
  const summaryText = summaryDrafts[summaryKey] ?? summary.text;

  useEffect(() => {
    async function refresh() {
      const jobsResult = await supabase.rpc("list_public_production_jobs_with_material");
      if (jobsResult.data) {
        setJobs(jobsResult.data);
        setUpdatedAt(new Date());
      }
    }
    const interval = window.setInterval(() => {
      void refresh();
    }, 15000);
    const onFocus = () => {
      void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const weekEnd = endOfWeek(week, { weekStartsOn: 1 });
  const currentWeek = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekAgendaJobs = useMemo(() => {
    const showingCurrentWeek = week.getTime() === currentWeek.getTime();
    return jobs
      .filter((job) => {
        const due = dateFromIso(job.due_date);
        const inWeek = due >= week && due <= weekEnd;
        const overdueBacklog = showingCurrentWeek && due < week && isStillOpen(job);
        return inWeek || overdueBacklog;
      })
      .sort(
        (a, b) =>
          a.due_date.localeCompare(b.due_date) ||
          a.work_order.localeCompare(b.work_order, "pt-BR", { numeric: true }),
      );
  }, [currentWeek, jobs, week, weekEnd]);

  const monthEnd = endOfMonth(month);
  const monthJobs = useMemo(
    () =>
      jobs
        .filter((job) => {
          const due = dateFromIso(job.due_date);
          return due >= month && due <= monthEnd;
        })
        .sort(
          (a, b) =>
            a.due_date.localeCompare(b.due_date) ||
            a.work_order.localeCompare(b.work_order, "pt-BR", { numeric: true }),
        ),
    [jobs, month, monthEnd],
  );
  const agendaJobs = view === "calendario" ? monthJobs : weekAgendaJobs;
  const periodLabel = view === "calendario" ? "no mês" : "na semana";

  const term = search.trim().toLocaleLowerCase("pt-BR");
  const weekJobs = agendaJobs.filter((job) => {
    if (!term) return true;
    const haystack = [job.client_name, job.work_order, job.description, materialNameOf(job) ?? ""];
    return haystack.join(" ").toLocaleLowerCase("pt-BR").includes(term);
  });
  const filtered = weekJobs.filter((job) => {
    if (stage === "todas") return true;
    return stage === "atrasadas" ? isOverdue(job) : job.stage === stage;
  });
  const overdueJobs = agendaJobs
    .filter(isOverdue)
    .sort((a, b) => overdueDays(b) - overdueDays(a));
  const activeCount = agendaJobs.filter(isStillOpen).length;
  const overdueCount = overdueJobs.length;
  const workload = stageCounts(agendaJobs);
  const hasFilters = Boolean(search.trim()) || stage !== "todas";

  const chips: { value: StageFilter; label: string; count: number; cls: string }[] = [
    {
      value: "todas",
      label: "Todas",
      count: weekJobs.length,
      cls: "border-border bg-card text-foreground",
    },
    {
      value: "atrasadas",
      label: "Atrasadas",
      count: weekJobs.filter(isOverdue).length,
      cls: "border-destructive/40 bg-destructive/10 text-destructive",
    },
    ...STAGES.map((item) => ({
      value: item.value as StageFilter,
      label: item.label,
      count: weekJobs.filter((job) => job.stage === item.value).length,
      cls: STAGE_BADGE[item.value] ?? "",
    })),
  ];

  function resetFilters() {
    setSearch("");
    setStage("todas");
  }

  function goToWeek(nextWeek: Date) {
    setWeek(nextWeek);
    resetFilters();
  }

  function openDetails(job: PublicJob) {
    setDetailJob(job);
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 sm:px-7">
          <BrandMark />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/gestao">
                <ShieldCheck /> Gestores
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-7 sm:px-7 sm:py-10">
        <div className="flex flex-col justify-between gap-6 border-b border-border pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-accent px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-accent-foreground">
              <CalendarDays className="size-3.5 text-primary" /> Agenda de produção
            </p>
            <h1 className="font-display text-3xl font-extrabold capitalize leading-none tracking-tight text-foreground sm:text-5xl">
              {view === "calendario" ? (
                format(month, "MMMM 'de' yyyy", { locale: ptBR })
              ) : (
                <>
                  Semana{" "}
                  <span className="whitespace-nowrap text-primary">
                    {format(week, "dd/MM")} — {format(weekEnd, "dd/MM")}
                  </span>
                </>
              )}
            </h1>
            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-stage-concluido opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-stage-concluido" />
              </span>
              Atualização ao vivo do andamento da produção.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="min-w-28 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
              <strong className="block font-display text-3xl leading-none text-foreground">
                {activeCount}
              </strong>
              <span className="mt-1.5 block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Em andamento {periodLabel}
              </span>
            </div>
            <div className="min-w-28 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 shadow-xs">
              <strong className="block font-display text-3xl leading-none text-destructive">
                {overdueCount}
              </strong>
              <span className="mt-1.5 block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Atrasados {periodLabel}
              </span>
            </div>
          </div>
        </div>

        <MonthlyHighlight jobs={jobs} kind={kind} />

        <section className="mt-5" aria-label="Resumo de serviços por etapa">
          <h2 className="mb-2 text-xs font-bold uppercase text-muted-foreground">
            Serviços {periodLabel}
          </h2>
          <dl className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
            {workload.map((item) => (
              <div key={item.value} className={cn("flex min-w-0 flex-col gap-1 rounded-lg border px-3 py-2 sm:min-w-28", item.badge)}>
                <dt className="order-2 break-words text-xs font-bold">{item.label}</dt>
                <dd className="text-2xl font-extrabold leading-none">{item.count}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div
          className="mt-6 grid grid-cols-2 gap-1 rounded-2xl border border-border bg-muted/60 p-1.5 shadow-inner sm:inline-flex"
          role="group"
          aria-label="Tipo de serviço"
        >
          {(
            [
              { value: "obra", label: "Obras" },
              { value: "rapido", label: `Serviços rápidos${rapidCount ? ` (${rapidCount})` : ""}` },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={kind === option.value}
              onClick={() => {
                setKind(option.value);
                setStage("todas");
              }}
              className={cn(
                  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-2 text-center text-sm leading-tight sm:px-5 font-bold transition sm:text-base focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0",
                kind === option.value
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:bg-card hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="my-6 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div
              className="grid grid-cols-2 gap-1 rounded-full border border-border bg-muted/60 p-1 shadow-inner"
              role="group"
              aria-label="Modo de visualização"
            >
              {(
                [
                  { value: "lista", label: "Lista" },
                  { value: "calendario", label: "Calendário" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={view === option.value}
                  onClick={() => {
                    setView(option.value);
                    setStage("todas");
                  }}
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition sm:text-base focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0",
                    view === option.value
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:flex">
              <Button
                size="icon"
                variant="outline"
                className="h-11 w-11 shrink-0 rounded-full font-bold"
                aria-label={view === "calendario" ? "Mês anterior" : "Semana anterior"}
                title={view === "calendario" ? "Mês anterior" : "Semana anterior"}
                onClick={() =>
                  view === "calendario"
                    ? setMonth(subMonths(month, 1))
                    : goToWeek(subWeeks(week, 1))
                }
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                className="h-11 rounded-full px-4 text-sm font-bold sm:text-base"
                onClick={() =>
                  view === "calendario" ? setMonth(startOfMonth(new Date())) : goToWeek(currentWeek)
                }
              >
                {view === "calendario" ? "Este mês" : "Esta semana"}
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="h-11 w-11 shrink-0 rounded-full font-bold"
                aria-label={view === "calendario" ? "Próximo mês" : "Próxima semana"}
                title={view === "calendario" ? "Próximo mês" : "Próxima semana"}
                onClick={() =>
                  view === "calendario"
                    ? setMonth(addMonths(month, 1))
                    : goToWeek(addWeeks(week, 1))
                }
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="h-11 rounded-full px-4 text-sm font-bold sm:text-base"
              onClick={() => {
                if (!summaryDate) setSummaryDate(isoDate(new Date()));
                setSummaryOpen(true);
              }}
            >
              <MessageCircle /> Resumos WhatsApp
            </Button>
            <div className="relative min-w-0 sm:w-72">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-11 rounded-full pl-9 pr-9 text-sm font-bold sm:text-base"
                placeholder="Buscar cliente, OS ou serviço"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Limpar busca"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            {hasFilters && (
              <Button
                variant="ghost"
                className="h-11 justify-start px-4 text-sm font-bold sm:justify-center sm:text-base"
                onClick={resetFilters}
              >
                <X /> Limpar filtros
              </Button>
            )}
          </div>
        </div>

        <div
          className="mb-5 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:gap-1.5"
          role="group"
          aria-label="Filtro rápido por setor"
        >
          {chips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              aria-pressed={stage === chip.value}
              onClick={() => setStage(chip.value)}
              className={cn(
                "flex h-11 min-w-0 items-center justify-between gap-1.5 rounded-full border px-2.5 text-sm font-bold transition sm:justify-start sm:px-3.5 sm:text-base focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0",
                chip.cls,
                stage === chip.value ? "border-foreground/30 opacity-100" : "opacity-75 hover:opacity-100",
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {chip.value === "atrasadas" && <AlertTriangle className="size-4 shrink-0" />}
                <span className="truncate">{chip.label}</span>
              </span>
              <span className="shrink-0 rounded-full bg-background/70 px-2 py-0.5 text-xs font-extrabold">
                {chip.count}
              </span>
            </button>
          ))}
        </div>

        {view === "calendario" ? (
          <MonthCalendar
            month={month}
            jobs={filtered}
            onOpen={openDetails}
          />
        ) : (
          <section
            className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
            aria-label="Agenda semanal"
          >
            <ul className="divide-y divide-border lg:hidden">
              {filtered.map((job) => (
                <ObraListItem key={job.id} job={job} onOpen={openDetails} />
              ))}
              {filtered.length === 0 && (
                <li className="px-4 py-16 text-center text-muted-foreground">
                  {hasFilters
                    ? "Nenhum serviço encontrado com esses filtros."
                    : "Nenhuma entrega prevista nesta semana."}
                </li>
              )}
            </ul>

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[950px] border-collapse text-left text-sm">
                <thead className="bg-muted/70 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    {["Entrega", "Cliente", "OS", "O que é", "Material", "Início", "Etapa", "Equipe"].map(
                      (label) => (
                        <th
                          key={label}
                          scope="col"
                          className="whitespace-nowrap border-b border-border px-4 py-3"
                        >
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((job) => {
                    const late = overdueDays(job);
                    return (
                      <tr
                        key={job.id}
                        onClick={() => openDetails(job)}
                        onKeyDown={(event) => event.key === "Enter" && openDetails(job)}
                        role="button"
                        tabIndex={0}
                        className={cn(
                          "cursor-pointer border-b border-border last:border-b-0 hover:bg-muted/60",
                          late > 0 && "bg-destructive/5",
                        )}
                      >
                        <td
                          className={cn(
                            "whitespace-nowrap px-4 py-3 font-semibold",
                            late > 0 && "text-destructive",
                          )}
                        >
                          <span className="flex items-center gap-2">
                            {late > 0 && <AlertTriangle className="size-4" aria-label="Atrasado" />}
                            {format(dateFromIso(job.due_date), "dd/MM/yyyy")}
                            {late > 0 && <span className="text-xs font-semibold">há {late}d</span>}
                          </span>
                        </td>
                        <td className="max-w-60 px-4 py-3 font-bold">{job.client_name}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono">
                          <span className="flex items-center gap-2">
                            {job.work_order}
                            {(job.photo_url || job.photo_back_url) && (
                              <Camera className="size-4 text-primary" aria-label="Ver foto da OS" />
                            )}
                          </span>
                        </td>
                        <td className="min-w-48 max-w-80 px-4 py-3 text-muted-foreground">
                          <span className="line-clamp-2">{job.description}</span>
                        </td>
                        <td className="min-w-40 max-w-64 px-4 py-3">{materialNameOf(job) || "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {format(dateFromIso(job.start_date), "dd/MM/yyyy")}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={cn(
                              STAGE_CHIP,
                              STAGE_BADGE[job.stage],
                            )}
                          >
                            {STAGE_LABELS[job.stage]}
                          </span>
                        </td>
                        <td className="min-w-40 px-4 py-3 text-muted-foreground">
                          {stageWorkerRows(job).length > 0 ? (
                            <ul className="space-y-1">
                              {stageWorkerRows(job).map((row) => (
                                <li key={row.stage} className="flex items-center gap-2 text-xs">
                                  <span
                                    className={cn(
                                      "min-w-0",
                                      STAGE_CHIP,
                                      STAGE_BADGE[row.stage],
                                    )}
                                  >
                                    {row.label}
                                  </span>
                                  <span className="min-w-0">{row.workers}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-16 text-center text-muted-foreground">
                        {hasFilters
                          ? "Nenhum serviço encontrado com esses filtros."
                          : "Nenhuma entrega prevista nesta semana."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <Dialog open={summaryOpen} onOpenChange={setSummaryOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Resumos WhatsApp · {kind === "obra" ? "Obras" : "Serviços rápidos"}</DialogTitle>
              <DialogDescription>
                {summary.rangeLabel} · {summary.count} {summary.count === 1 ? "serviço pendente" : "serviços pendentes"}
              </DialogDescription>
            </DialogHeader>
            <Tabs value={summaryPeriod} onValueChange={(value) => {
              if (value === "diario" || value === "semanal" || value === "mensal") setSummaryPeriod(value);
            }}>
              <TabsList className="grid w-full grid-cols-3" aria-label="Período do resumo">
                <TabsTrigger value="diario">Diário</TabsTrigger>
                <TabsTrigger value="semanal">Semanal</TabsTrigger>
                <TabsTrigger value="mensal">Mensal</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="space-y-2">
              <label htmlFor="summary-date" className="text-sm font-medium">Data de referência</label>
              <Input id="summary-date" type="date" value={summaryDate} onChange={(event) => {
                if (event.target.value) setSummaryDate(event.target.value);
              }} />
            </div>
            <div className="space-y-2">
              <label htmlFor="summary-message" className="text-sm font-medium">Mensagem</label>
              <Textarea
                id="summary-message"
                className="h-72 resize-y border-l-4 border-l-primary bg-muted p-4 text-sm leading-relaxed"
                value={summaryText}
                onChange={(event) => {
                  const text = event.target.value;
                  setSummaryDrafts((drafts) => ({ ...drafts, [summaryKey]: text }));
                }}
              />
            </div>
            {summary.count > 0 && summaryText.trim() ? (
              <Button asChild className="h-11 w-full text-sm font-bold sm:text-base">
                <a href={summaryWhatsAppLink(summaryText)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> Enviar no WhatsApp
                </a>
              </Button>
            ) : (
              <Button disabled className="h-11 w-full text-sm font-bold disabled:opacity-70">
                <MessageCircle /> Enviar no WhatsApp
              </Button>
            )}
          </DialogContent>
        </Dialog>
        <WorkOrderDetailsDialog
          job={detailJob}
          onClose={() => setDetailJob(null)}
          onViewPhoto={() => {
            if (detailJob) {
              setPhotoJob(detailJob);
              setDetailJob(null);
            }
          }}
        />
        <WorkOrderPhotoDialog
          open={photoJob !== null}
          front={photoJob?.photo_url ?? null}
          back={photoJob?.photo_back_url ?? null}
          summary={photoJob?.photo_summary ?? null}
          job={photoJob ?? null}
          title={photoJob ? `OS ${photoJob.work_order} — ${photoJob.client_name}` : ""}
          onClose={() => setPhotoJob(null)}
        />
        {overdueJobs.length > 0 && (
          <div
            className="fixed inset-x-0 bottom-0 z-40 flex min-h-10 items-center gap-2 border-t-2 border-destructive bg-alert-strip px-3 py-1.5 text-alert-strip-foreground shadow-lg sm:min-h-12 sm:px-5"
            role="status"
            aria-label="Alerta de serviços atrasados"
          >
            <div className="flex shrink-0 items-center gap-1.5 font-display text-[11px] font-extrabold uppercase text-destructive-foreground sm:gap-2 sm:text-sm">
              <span className="size-1.5 animate-pulse rounded-full bg-destructive-foreground sm:size-2" />{" "}
              Urgente
            </div>
            <span className="min-w-0 flex-1 truncate text-xs font-bold sm:text-sm">
              {overdueCount} {overdueCount === 1 ? "ordem atrasada" : "ordens atrasadas"} nesta
              semana
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStage("atrasadas");
              }}
              className="shrink-0 rounded border border-alert-strip-foreground/40 px-2 py-1 text-[11px] font-bold hover:bg-alert-strip-foreground/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-alert-strip-foreground sm:px-3 sm:text-xs"
            >
              Ver atrasos
            </button>
          </div>
        )}
        <footer className="mb-14 mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" />{" "}
            {updatedAt
              ? `Atualizado às ${format(updatedAt, "HH:mm")} · Dados de pagamento são visíveis somente para gestores.`
              : "Dados de pagamento são visíveis somente para gestores."}
          </span>
          <Link to="/gestao" className="flex items-center gap-1.5 hover:text-foreground">
            <ShieldCheck className="size-4" /> Acesso de gestores
          </Link>
        </footer>
      </main>
    </div>
  );
}

function WorkOrderDetailsDialog({
  job,
  onClose,
  onViewPhoto,
}: {
  job: PublicJob | null;
  onClose: () => void;
  onViewPhoto: () => void;
}) {
  const late = job ? overdueDays(job) : 0;
  const hasPhoto = Boolean(job?.photo_url || job?.photo_back_url);
  return (
    <Dialog open={job !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {job ? `OS ${job.work_order} — ${job.client_name}` : "Detalhes da ordem"}
          </DialogTitle>
          <DialogDescription>
            Resumo público da ordem de serviço. Endereço e pagamento ficam disponíveis somente para gestores.
          </DialogDescription>
        </DialogHeader>
        {job && (
          <div className="space-y-5">
            <StageTimeBlock job={job} />
            <WorkersBlock job={job} />
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn(STAGE_CHIP, STAGE_BADGE[job.stage])}>
                {STAGE_LABELS[job.stage]}
              </span>
              {late > 0 && (
                <span className="flex items-center gap-1 text-sm font-bold text-destructive">
                  <AlertTriangle className="size-4" /> Atrasado há {late}{" "}
                  {late === 1 ? "dia" : "dias"}
                </span>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">Cliente</dt>
                <dd className="mt-1 font-semibold">{job.client_name}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">Material</dt>
                <dd className="mt-1 font-semibold">{job.material_name || "Não definido"}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">Entrega</dt>
                <dd className="mt-1 font-semibold">
                  {format(dateFromIso(job.due_date), "dd/MM/yyyy")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">Início</dt>
                <dd className="mt-1 font-semibold">
                  {format(dateFromIso(job.start_date), "dd/MM/yyyy")}
                </dd>
              </div>
            </dl>
            <div className="border-l-4 border-primary bg-muted p-4">
              <p className="mb-1 text-xs font-bold uppercase text-primary">O que será feito</p>
              <p className="text-base leading-relaxed">{job.description}</p>
            </div>
            <Button
              className="h-11 w-full text-sm font-bold disabled:opacity-70 disabled:cursor-not-allowed disabled:pointer-events-auto"
              variant={hasPhoto ? "default" : "outline"}
              onClick={onViewPhoto}
              disabled={!hasPhoto}
            >
              <FileText />
              {hasPhoto
                ? `Ver foto da OS${job.photo_url && job.photo_back_url ? " (frente e verso)" : ""}`
                : "Foto da OS ainda não anexada"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function WorkersBlock({ job }: { job: PublicJob }) {
  const rows = stageWorkerRows(job);
  if (rows.length === 0) return null;
  return (
    <div className="border-l-4 border-primary bg-muted p-3">
      <p className="mb-1.5 text-xs font-bold uppercase text-primary">Quem está realizando</p>
      <ul className="space-y-1 text-sm">
        {rows.map((row) => (
          <li key={row.stage} className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
              "min-w-0",
              STAGE_CHIP,
              STAGE_BADGE[row.stage],
              )}
            >
              {row.label}
            </span>
            <span className="min-w-0 font-semibold">{row.workers}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ObraListItem({
  job,
  onOpen,
}: {
  job: PublicJob;
  onOpen: (job: PublicJob) => void;
}) {
  const hasPhoto = Boolean(job.photo_url || job.photo_back_url);
  const late = overdueDays(job);
  return (
    <li
      onClick={() => onOpen(job)}
      onKeyDown={(event) => event.key === "Enter" && onOpen(job)}
      role="button"
      tabIndex={0}
      className={cn("cursor-pointer active:bg-muted", late > 0 && "bg-destructive/5")}
    >
      <div className="flex items-center gap-2 bg-foreground px-4 py-2.5 text-background">
        <Gem className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-display text-sm font-bold uppercase tracking-wide">
          {job.material_name || "Material não definido"}
        </span>
        <span className={cn("shrink-0", STAGE_CHIP, STAGE_BADGE[job.stage])}>
          {STAGE_LABELS[job.stage]}
        </span>
      </div>
      <div className="p-4">
        <span
          className={cn(
            "flex min-w-0 items-center gap-2 text-sm font-bold",
            late > 0 && "text-destructive",
          )}
        >
          {late > 0 && <AlertTriangle className="size-4 shrink-0" aria-label="Atrasado" />}
          <span className="truncate">Entrega {format(dateFromIso(job.due_date), "dd/MM/yyyy")}</span>
          {late > 0 && (
            <span className="shrink-0 text-xs font-semibold">
              há {late} {late === 1 ? "dia" : "dias"}
            </span>
          )}
        </span>
        <p className="mt-2 truncate text-base font-bold">{job.client_name}</p>
        <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{job.description}</p>
        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <div className="flex gap-1">
            <dt className="font-semibold uppercase">OS</dt>
            <dd className="font-mono">{job.work_order}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="font-semibold uppercase">Início</dt>
            <dd>{format(dateFromIso(job.start_date), "dd/MM/yyyy")}</dd>
          </div>
        </dl>
        {stageWorkerRows(job).length > 0 && (
          <ul className="mt-2 space-y-1">
            {stageWorkerRows(job).map((row) => (
              <li key={row.stage} className="flex min-w-0 items-center gap-1.5 text-xs">
                <span className={cn("min-w-0", STAGE_CHIP, STAGE_BADGE[row.stage])}>
                  {row.label}
                </span>
                <span className="min-w-0 truncate font-semibold">{row.workers}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs font-semibold text-primary">
          Toque para ver detalhes da OS {hasPhoto && "e a foto"}
        </p>
      </div>
    </li>
  );
}

function StageTimeBlock({ job }: { job: PublicJob }) {
  const rows = stageTimeRows(job);
  if (rows.length === 0) return null;
  return (
    <div className="border-l-4 border-stage-corte bg-muted p-3">
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-primary">
        <Timer className="size-4 shrink-0" aria-hidden="true" /> Tempo por etapa
      </p>
      <ul className="space-y-1 text-sm leading-snug">
        {rows.map((row) => (
          <li key={row.label}>
            <strong className="font-bold">{row.label}</strong>
            {row.duration ? (
              <>: {row.duration}</>
            ) : row.startedAt ? (
              <>: em andamento — iniciado {format(new Date(row.startedAt), "dd/MM/yyyy 'às' HH'h'mm")}</>
            ) : (
              ": encerrado"
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
