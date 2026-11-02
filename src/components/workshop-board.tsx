import { ArrowRight, CheckCircle2, AlertTriangle, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  STAGES,
  STAGE_BADGE,
  STAGE_CHIP,
  isOverdue,
  dateFromIso,
  type Material,
  type ProductionJob,
  type ProductionStage,
} from "@/lib/production";
import { format } from "date-fns";

const ORDER: ProductionStage[] = STAGES.map((s) => s.value);

export function nextStageOf(stage: ProductionStage): ProductionStage | null {
  const i = ORDER.indexOf(stage);
  return i >= 0 && i < ORDER.length - 1 ? (ORDER[i + 1] ?? null) : null;
}

export function WorkshopBoard({
  jobs,
  materials,
  updatingId,
  onAdvance,
}: {
  jobs: ProductionJob[];
  materials: Material[];
  updatingId: string | null;
  onAdvance: (job: ProductionJob, stage: ProductionStage) => void;
}) {
  return (
    <section className="my-6">
      <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-extrabold">
        <LayoutGrid className="size-5 text-primary" /> Quadro da oficina
      </h2>
      <div className="flex snap-x gap-3 overflow-x-auto pb-3">
        {STAGES.map((stage) => {
          const list = jobs
            .filter((j) => j.stage === stage.value)
            .sort((a, b) => a.due_date.localeCompare(b.due_date))
            .slice(0, stage.value === "concluido" ? 10 : undefined);
          return (
            <div
              key={stage.value}
              className="w-72 shrink-0 snap-start rounded-2xl border border-border bg-muted/40 p-3"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className={`${STAGE_CHIP} ${STAGE_BADGE[stage.value]}`}>{stage.label}</span>
                <span className="text-sm font-bold text-muted-foreground">{list.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {list.map((job) => {
                  const next = nextStageOf(job.stage);
                  const late = isOverdue(job);
                  const material = materials.find((m) => m.id === job.material_id)?.name;
                  return (
                    <div
                      key={job.id}
                      className={`rounded-xl border bg-card p-3 shadow-sm ${late ? "border-destructive/60" : "border-border"}`}
                    >
                      <p className="font-bold leading-tight">{job.client_name}</p>
                      <p className="text-xs text-muted-foreground">
                        OS {job.work_order}
                        {material ? ` · ${material}` : ""}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm">{job.description}</p>
                      <p
                        className={`mt-1 flex items-center gap-1 text-xs font-bold ${late ? "text-destructive" : "text-muted-foreground"}`}
                      >
                        {late && <AlertTriangle className="size-4" />}
                        Entrega {format(dateFromIso(job.due_date), "dd/MM")}
                      </p>
                      {next && (
                        <Button
                          className="mt-2 h-11 w-full"
                          variant="outline"
                          disabled={updatingId === job.id}
                          onClick={() => onAdvance(job, next)}
                        >
                          {next === "concluido" ? <CheckCircle2 /> : <ArrowRight />}
                          {next === "concluido"
                            ? "Concluir"
                            : `Mover p/ ${STAGES.find((s) => s.value === next)?.label}`}
                        </Button>
                      )}
                    </div>
                  );
                })}
                {list.length === 0 && (
                  <p className="py-4 text-center text-sm text-muted-foreground">Nenhum serviço</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
