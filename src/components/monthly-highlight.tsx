import { useState } from "react";
import { addMonths, format, startOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, FileText, PieChart, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AgendaJob } from "@/lib/production";
import { monthlySummary } from "@/lib/monthly-summary";
import { cn } from "@/lib/utils";

export function MonthlyHighlight({ jobs, kind }: {
  jobs: ReadonlyArray<Pick<AgendaJob, "due_date" | "stage">>;
  kind: "obra" | "rapido" | "medicao";
}) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const totals = monthlySummary(jobs, month);
  const measurement = kind === "medicao";
  const metrics = [
    { label: "OS do mês", value: totals.total, icon: FileText, color: "text-foreground" },
    { label: measurement ? "Realizadas" : "Concluídas", value: totals.completed, icon: CheckCircle2, color: "text-stage-concluido-text" },
    { label: measurement ? "Pendentes" : "Em produção", value: totals.active, icon: Timer, color: "text-stage-instalacao-text" },
    { label: "Taxa de conclusão", value: `${totals.completionRate}%`, icon: PieChart, color: "text-primary" },
  ];

  return (
    <section aria-label="Destaque mensal" className="mt-6 border-y border-border bg-accent/30 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
            <CalendarDays className="size-5 text-primary" aria-hidden="true" /> Destaque mensal
          </h2>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            {measurement ? "Medições" : kind === "rapido" ? "Serviços rápidos" : "Obras"}
          </p>
        </div>
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
          <Button variant="ghost" size="icon" aria-label="Mês anterior do destaque" title="Mês anterior do destaque" onClick={() => setMonth(subMonths(month, 1))}>
            <ChevronLeft />
          </Button>
          <span className="min-w-40 text-center text-sm font-bold capitalize text-foreground" aria-live="polite">
            {format(month, "MMMM 'de' yyyy", { locale: ptBR })}
          </span>
          <Button variant="ghost" size="icon" aria-label="Próximo mês do destaque" title="Próximo mês do destaque" onClick={() => setMonth(addMonths(month, 1))}>
            <ChevronRight />
          </Button>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="min-w-0 rounded-lg border border-border bg-card px-4 py-3">
            <dt className="flex min-h-8 items-center gap-2 text-xs font-semibold text-muted-foreground">
              <metric.icon className={cn("size-4 shrink-0", metric.color)} aria-hidden="true" />
              <span>{metric.label}</span>
            </dt>
            <dd className={cn("mt-2 font-display text-3xl font-extrabold leading-none", metric.color)}>{metric.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}