import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, Camera, CalendarDays, Gem, MapPin } from "lucide-react";

import { cn } from "@/lib/utils";
import { MeasurementMapsButton } from "@/components/measurement-maps-button";
import {
  dateFromIso,
  isoDate,
  MEASUREMENT_STATUS_LABELS,
  measurementStatus,
  overdueDays,
  stageWorkerRows,
  STAGE_BADGE,
  STAGE_CHIP,
  STAGE_LABELS,
  type MeasurementJob,
  type PublicJob,
} from "@/lib/production";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

type AgendaItem = PublicJob | MeasurementJob;

type Props = {
  month: Date;
  jobs: AgendaItem[];
  onOpen: (job: AgendaItem) => void;
  /** Measurement view: hides material, stage and team; shows address and phone instead. */
  measurement?: boolean;
};

function JobCard({
  job,
  onOpen,
  compact,
  measurement,
}: {
  job: AgendaItem;
  onOpen: Props["onOpen"];
  compact?: boolean;
  measurement?: boolean;
}) {
  const isMeasurement = Boolean(measurement);
  const late = isMeasurement
    ? measurementStatus(job) === "atrasada"
      ? overdueDays(job)
      : 0
    : overdueDays(job);
  const hasPhoto = Boolean(job.photo_url || job.photo_back_url);
  const address = "address" in job ? job.address : null;
  const phone = "phone" in job ? job.phone : null;
  const materialName = "material_name" in job ? job.material_name : null;
  return (
    <div className="min-w-0">
    <button
      type="button"
      onClick={() => onOpen(job)}
      title={`${job.client_name} — OS ${job.work_order}`}
      className={cn(
        "w-full min-w-0 border-l-4 px-2 py-1.5 text-left transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        isMeasurement
          ? cn(
              "bg-card",
              measurementStatus(job) === "atrasada" && "border-l-destructive",
              measurementStatus(job) === "agendada" && "border-l-stage-instalacao",
              measurementStatus(job) === "marcada" && "border-l-stage-concluido",
            )
          : STAGE_BADGE[job.stage],
        late > 0 && "ring-1 ring-destructive",
      )}
    >
      <span className="flex min-w-0 items-center gap-1 text-xs font-bold">
        {late > 0 && (
          <AlertTriangle className="size-3 shrink-0 text-destructive" aria-label="Atrasado" />
        )}
        <span className="truncate">{job.client_name}</span>
        {hasPhoto && <Camera className="ml-auto size-3 shrink-0" aria-label="Tem foto da OS" />}
      </span>
      <span className="flex min-w-0 gap-1 text-[11px] font-semibold opacity-90">
        <span className="shrink-0 font-mono">OS {job.work_order}</span>
        <span className="truncate">
          ·{" "}
          {isMeasurement
            ? MEASUREMENT_STATUS_LABELS[measurementStatus(job)]
            : STAGE_LABELS[job.stage]}
        </span>
      </span>
      {!compact && (
        <>
          {isMeasurement && address && (
            <span className="flex min-w-0 items-start gap-1 text-[11px]">
              <MapPin className="mt-0.5 size-3 shrink-0 text-primary" aria-hidden="true" />
              <span className="line-clamp-2">{address}</span>
            </span>
          )}
          {!isMeasurement && (
            <span className="flex min-w-0 items-center gap-1 text-[11px]">
              <Gem className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{materialName || "Material não definido"}</span>
            </span>
          )}
          <span className="line-clamp-2 text-[11px] opacity-80">{job.description}</span>
          {!isMeasurement &&
            stageWorkerRows(job as PublicJob).map((row) => (
              <span key={row.stage} className="flex min-w-0 items-center gap-1 text-[11px]">
                <span className={cn("min-w-0", STAGE_CHIP, STAGE_BADGE[row.stage])}>
                  {row.label}
                </span>
                <span className="truncate font-semibold">{row.workers}</span>
              </span>
            ))}
          {isMeasurement && phone && (
            <span className="truncate text-[11px] font-bold text-primary">{phone}</span>
          )}
          <span className="block text-[11px] opacity-80">
            Início {format(dateFromIso(job.start_date), "dd/MM")}
            {late > 0 && ` · há ${late}d`}
          </span>
        </>
      )}
    </button>
    {isMeasurement && address && (
      <div className="px-2 py-1">
        <MeasurementMapsButton address={address} />
      </div>
    )}
    </div>
  );
}

export function MonthCalendar({ month, jobs, onOpen, measurement }: Props) {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });
  const byDay = new Map<string, AgendaItem[]>();
  for (const job of jobs) {
    const list = byDay.get(job.due_date) ?? [];
    list.push(job);
    byDay.set(job.due_date, list);
  }
  const today = new Date();
  const daysWithJobs = days.filter((day) => isSameMonth(day, month) && byDay.has(isoDate(day)));

  return (
    <section className="border border-border bg-card" aria-label="Calendário mensal">
      {/* Phone: one block per day that has deliveries */}
      <ul className="divide-y divide-border lg:hidden">
        {daysWithJobs.map((day) => (
          <li key={isoDate(day)} className="p-3">
            <p
              className={cn(
                "mb-2 text-sm font-bold capitalize",
                isSameDay(day, today) && "text-primary",
              )}
            >
              {format(day, "EEEE, dd/MM", { locale: ptBR })}
            </p>
            <div className="space-y-2">
              {(byDay.get(isoDate(day)) ?? []).map((job) => (
                <JobCard key={job.id} job={job} onOpen={onOpen} measurement={measurement ?? false} />
              ))}
            </div>
          </li>
        ))}
        {daysWithJobs.length === 0 && (
          <li className="px-4 py-16 text-center text-muted-foreground">
            Nenhuma entrega prevista neste mês.
          </li>
        )}
      </ul>

      {/* Computer: full month grid */}
      <div className="hidden lg:block">
        <div className="grid grid-cols-7 border-b border-border bg-muted text-xs font-bold uppercase text-muted-foreground">
          {WEEKDAYS.map((label) => (
            <div key={label} className="px-2 py-3 text-center">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const inMonth = isSameMonth(day, month);
            const dayJobs = inMonth ? (byDay.get(isoDate(day)) ?? []) : [];
            return (
              <div
                key={isoDate(day)}
                className={cn(
                  "min-h-32 min-w-0 space-y-1 border-b border-r border-border p-1.5 [&:nth-child(7n)]:border-r-0",
                  !inMonth && "bg-muted/40",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs font-bold",
                    inMonth ? "text-foreground" : "text-muted-foreground/50",
                    isSameDay(day, today) && "bg-primary text-primary-foreground",
                  )}
                >
                  {format(day, "d")}
                </span>
                {dayJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onOpen={onOpen}
                    measurement={measurement ?? false}
                    compact={dayJobs.length > 2}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
