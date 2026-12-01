import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { addDays, endOfWeek, format, isWithinInterval, startOfWeek } from "date-fns";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  LogOut,
  Pencil,
  Plus,
  Printer,
  Search,
  Sparkles,
  Users,
  MessageCircle,
  LayoutGrid,
  Wallet,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { generateWorkOrderSummary } from "@/lib/work-order-summary.functions";
import { extractWorkOrderFields } from "@/lib/work-order-extract.functions";

import { WORK_ORDER_BUCKET } from "@/components/work-order-photo";
import { FinancialEditor } from "@/components/financial-editor";
import { WorkshopBoard } from "@/components/workshop-board";
import { MaterialsEditor } from "@/components/materials-editor";
import { QuoteEditor } from "@/components/quote-editor";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import {
  isoDate,
  isOverdue,
  STAGES,
  STAGE_BADGE,
  STAGE_LABELS,
  deliveryDate,
  type Material,
  type ProductionJob,
  type ProductionStage,
  formatDuration,
} from "@/lib/production";

export const Route = createFileRoute("/_authenticated/gestao")({
  head: () => ({
    meta: [
      { title: "Gestão da Produção | Marmoraria Forte" },
      { name: "description", content: "Área de gestão da agenda de produção da Marmoraria Forte." },
      { property: "og:title", content: "Gestão da Produção | Marmoraria Forte" },
      { property: "og:description", content: "Área reservada para gestão da produção." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ManagementPage,
});

type JobForm = {
  client_name: string;
  work_order: string;
  description: string;
  seller: string;
  start_date: string;
  due_date: string;
  stage: ProductionStage;
  address: string;
  material_id: string;
  job_kind: "obra" | "rapido";
  payment_details: string;
  total_amount: string;
  phone: string;
  notes: string;
  photo_url: string;
  photo_back_url: string;
  cutting_workers: string;
  finishing_workers: string;
  installation_workers: string;
};

const DEFAULT_WORKERS = {
  cutting_workers: ["Matheus"],
  finishing_workers: ["Gustavo", "Borogodó"],
  installation_workers: ["Gabriel", "Bele"],
} as const;

const WORKER_LABELS = {
  cutting_workers: "Corte",
  finishing_workers: "Acabamento",
  installation_workers: "Instalação",
} as const;

type WorkerField = keyof typeof WORKER_LABELS;
type DashboardPeriod = "hoje" | "amanha" | "semana" | "atrasadas" | "todas";
type DashboardStage = ProductionStage | "todos";

const DASHBOARD_PERIODS: Array<{ value: DashboardPeriod; label: string }> = [
  { value: "hoje", label: "Hoje" },
  { value: "amanha", label: "Amanhã" },
  { value: "semana", label: "Esta semana" },
  { value: "atrasadas", label: "Atrasadas" },
  { value: "todas", label: "Todas" },
];

const NEXT_STAGE: Partial<Record<ProductionStage, ProductionStage>> = {
  aguardando: "corte",
  medicao: "corte",
  corte: "acabamento",
  acabamento: "instalacao",
  instalacao: "concluido",
};

function workersForStage(job: ProductionJob, stage = job.stage) {
  if (stage === "corte") return job.cutting_workers;
  if (stage === "acabamento") return job.finishing_workers;
  if (stage === "instalacao") return job.installation_workers;
  return [job.cutting_workers, job.finishing_workers, job.installation_workers]
    .filter(Boolean)
    .join(", ");
}

function workerList(job: ProductionJob) {
  return [job.cutting_workers, job.finishing_workers, job.installation_workers]
    .flatMap((value) => (value ?? "").split(","))
    .map((value) => value.trim())
    .filter(Boolean);
}

function isInDashboardPeriod(job: ProductionJob, period: DashboardPeriod) {
  const today = new Date();
  const dueDate = new Date(`${job.due_date}T12:00:00`);
  if (period === "todas") return true;
  if (period === "atrasadas") return isOverdue(job);
  if (period === "hoje") return job.due_date === isoDate(today);
  if (period === "amanha") return job.due_date === isoDate(addDays(today, 1));
  return isWithinInterval(dueDate, {
    start: startOfWeek(today, { weekStartsOn: 1 }),
    end: endOfWeek(today, { weekStartsOn: 1 }),
  });
}

const emptyForm = (): JobForm => {
  const today = isoDate(new Date());
  return {
    client_name: "",
    work_order: "",
    description: "",
    seller: "",
    start_date: today,
    due_date: deliveryDate(today),
    stage: "aguardando",
    address: "",
    payment_details: "",
    total_amount: "",
    phone: "",
    notes: "",
    material_id: "",
    job_kind: "obra",
    photo_url: "",
    photo_back_url: "",
    cutting_workers: DEFAULT_WORKERS.cutting_workers.join(", "),
    finishing_workers: DEFAULT_WORKERS.finishing_workers.join(", "),
    installation_workers: DEFAULT_WORKERS.installation_workers.join(", "),
  };
};

function ManagementPage() {
  const navigate = useNavigate();
  const { queryClient } = Route.useRouteContext();
  const [jobs, setJobs] = useState<ProductionJob[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JobForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoBackFile, setPhotoBackFile] = useState<File | null>(null);
  const [summary, setSummary] = useState("");
  const [summaryPublished, setSummaryPublished] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dashboardPeriod, setDashboardPeriod] = useState<DashboardPeriod>("hoje");
  const [dashboardStage, setDashboardStage] = useState<DashboardStage>("todos");
  const [dashboardWorker, setDashboardWorker] = useState("todos");
  const [updatingStageId, setUpdatingStageId] = useState<string | null>(null);
  const generateFn = useServerFn(generateWorkOrderSummary);
  const extractFn = useServerFn(extractWorkOrderFields);
  const [reading, setReading] = useState(false);
  const [uncertain, setUncertain] = useState<string[]>([]);
  const [uncertainConfirmed, setUncertainConfirmed] = useState(false);

  async function toDataUrl(file: File) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  async function createFromPhoto(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, 2);
    if (!list.length) return;
    setReading(true);
    const toastId = toast.loading("Lendo a foto da OS...");
    try {
      const images = await Promise.all(list.map(toDataUrl));
      const result = await extractFn({ data: { images } });
      if (!result.fields) { toast.error(result.error ?? "Falha ao ler a foto.", { id: toastId }); return; }
      const f = result.fields;
      const material = f.material ? materials.find((m) => m.name.toLowerCase() === f.material.toLowerCase()) ?? materials.find((m) => m.name.toLowerCase().includes(f.material.toLowerCase()) || f.material.toLowerCase().includes(m.name.toLowerCase())) : undefined;
      const base = emptyForm();
      openNew();
      setPhotoFile(list[0] ?? null);
      setPhotoBackFile(list[1] ?? null);
      setForm({
        ...base,
        work_order: f.work_order, client_name: f.client_name, seller: f.seller, job_kind: f.job_kind,
        description: f.description || (f.material && !material ? `Material: ${f.material}` : ""),
        due_date: base.due_date, address: f.address, phone: f.phone,
        payment_details: f.payment_details, total_amount: f.total_amount, notes: f.notes,
        material_id: material?.id ?? "",
      });
      setUncertain(f.uncertain.filter((k) => k !== "due_date").map((k) => (k === "material" ? "material_id" : k)));
      setUncertainConfirmed(false);
      toast.success(f.uncertain.length ? "Campos preenchidos. Confira os destacados antes de salvar." : "Campos preenchidos. Confira antes de salvar.", { id: toastId });
    } catch {
      toast.error("Falha ao ler a foto.", { id: toastId });
    } finally {
      setReading(false);
    }
  }

  async function loadJobs() {
    const { data, error } = await supabase.from("production_jobs").select("*").order("due_date");
    if (error) toast.error("Não foi possível carregar as produções.");
    else setJobs(data ?? []);
  }

  async function loadMaterials() {
    const { data, error } = await supabase.from("materials").select("*").order("name");
    if (error) toast.error("Não foi possível carregar os materiais.");
    else setMaterials(data ?? []);
  }
  useEffect(() => {
    void loadJobs();
    void loadMaterials();
  }, []);

  function openNew() {
    setUncertain([]);
    setUncertainConfirmed(false);
    setPhotoFile(null);
    setPhotoBackFile(null);
    setEditingId(null);
    setForm(emptyForm());
    setSummary("");
    setSummaryPublished(false);
    setOpen(true);
  }
  function openEdit(job: ProductionJob) {
    setUncertain([]);
    setPhotoFile(null);
    setPhotoBackFile(null);
    setEditingId(job.id);
    setSummary(job.photo_summary ?? job.photo_summary_draft ?? "");
    setSummaryPublished(Boolean(job.photo_summary));
    setForm({
      client_name: job.client_name,
      work_order: job.work_order,
      description: job.description,
      seller: job.seller,
      start_date: job.start_date,
      due_date: job.due_date,
      stage: job.stage,
      material_id: job.material_id ?? "",
      job_kind: job.job_kind === "rapido" ? "rapido" : "obra",
      address: job.address ?? "",
      payment_details: job.payment_details ?? "",
      total_amount: job.total_amount?.toString() ?? "",
      phone: job.phone ?? "",
      notes: job.notes ?? "",
      photo_url: job.photo_url ?? "",
      photo_back_url: job.photo_back_url ?? "",
      cutting_workers: job.cutting_workers ?? DEFAULT_WORKERS.cutting_workers.join(", "),
      finishing_workers: job.finishing_workers ?? DEFAULT_WORKERS.finishing_workers.join(", "),
      installation_workers:
        job.installation_workers ?? DEFAULT_WORKERS.installation_workers.join(", "),
    });
    setOpen(true);
  }

  function updateField<K extends keyof JobForm>(key: K, value: JobForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function generateSummary() {
    if (!editingId) return;
    setGenerating(true);
    try {
      const result = await generateFn({ data: { jobId: editingId } });
      if (result.error || !result.draft) toast.error(result.error ?? "Falha ao gerar o resumo.");
      else {
        setSummary(result.draft);
        toast.success("Resumo gerado. Confira e aprove.");
      }
    } catch {
      toast.error("Falha ao gerar o resumo.");
    }
    setGenerating(false);
  }

  async function publishSummary(show: boolean) {
    if (!editingId) return;
    const text = summary.trim();
    const { error } = await supabase
      .from("production_jobs")
      .update(
        show
          ? {
              photo_summary: text,
              photo_summary_draft: text,
              photo_summary_approved_at: new Date().toISOString(),
            }
          : {
              photo_summary: null,
              photo_summary_draft: text || null,
              photo_summary_approved_at: null,
            },
      )
      .eq("id", editingId);
    if (error) {
      toast.error("Não foi possível salvar o resumo.");
      return;
    }
    setSummaryPublished(show);
    toast.success(show ? "Resumo aprovado e visível para a equipe." : "Resumo ocultado da equipe.");
    await loadJobs();
  }

  const normalizeOs = (v: string) => v.trim().toLowerCase().replace(/^os\s*/, "").replace(/^0+/, "");
  const duplicateJob = form.work_order.trim()
    ? jobs.find((j) => j.id !== editingId && normalizeOs(j.work_order) === normalizeOs(form.work_order))
    : undefined;

  async function saveJob(event: FormEvent) {
    event.preventDefault();
    if (duplicateJob) {
      toast.error(`A OS ${duplicateJob.work_order} já está cadastrada. Abra o serviço existente para não duplicar.`);
      return;
    }
    if (uncertain.length && !uncertainConfirmed) {
      toast.error("Confirme os campos destacados antes de salvar.");
      return;
    }
    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      setSaving(false);
      await navigate({ to: "/auth" });
      return;
    }
    async function uploadPhoto(file: File | null, current: string) {
      if (!file) return current || null;
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const upload = await supabase.storage
        .from(WORK_ORDER_BUCKET)
        .upload(path, file, { contentType: file.type });
      if (upload.error) throw upload.error;
      return path;
    }
    let photoPath: string | null;
    let photoBackPath: string | null;
    try {
      photoPath = await uploadPhoto(photoFile, form.photo_url);
      photoBackPath = await uploadPhoto(photoBackFile, form.photo_back_url);
    } catch {
      setSaving(false);
      toast.error("Não foi possível enviar a foto da OS.");
      return;
    }
    const photosChanged = Boolean(photoFile || photoBackFile);
    const payload = {
      photo_url: photoPath,
      photo_back_url: photoBackPath,
      ...(photosChanged
        ? { photo_summary: null, photo_summary_draft: null, photo_summary_approved_at: null }
        : {}),
      client_name: form.client_name.trim(),
      work_order: form.work_order.trim(),
      description: form.description.trim(),
      seller: form.seller.trim(),
      start_date: form.start_date,
      due_date: form.due_date,
      stage: form.stage,
      material_id: form.material_id || null,
      job_kind: form.job_kind,
      address: form.address.trim() || null,
      payment_details: form.payment_details.trim() || null,
      total_amount: form.total_amount ? Number(form.total_amount.replace(",", ".")) : null,
      phone: form.phone.trim() || null,
      notes: form.notes.trim() || null,
      cutting_workers: form.cutting_workers.trim() || null,
      finishing_workers: form.finishing_workers.trim() || null,
      installation_workers: form.installation_workers.trim() || null,
    };
    const result = editingId
      ? await supabase
          .from("production_jobs")
          .update(payload)
          .eq("id", editingId)
          .select("id")
          .single()
      : await supabase.from("production_jobs").insert({ ...payload, created_by: user.id });
    setSaving(false);
    if (result.error) {
      toast.error(
        result.error.code === "23505"
          ? "Essa OS já está cadastrada."
          : "Não foi possível salvar o serviço.",
      );
      return;
    }
    toast.success(editingId ? "Serviço atualizado." : "Serviço cadastrado.");
    setOpen(false);
    await loadJobs();
  }

  async function updateJobStage(job: ProductionJob, stage: ProductionStage) {
    setUpdatingStageId(job.id);
    const { error } = await supabase.from("production_jobs").update({ stage }).eq("id", job.id);
    setUpdatingStageId(null);
    if (error) {
      toast.error("Não foi possível atualizar a etapa.");
      return;
    }
    toast.success(`${job.work_order} agora está em ${STAGE_LABELS[stage]}.`);
    await loadJobs();
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const term = search.trim().toLocaleLowerCase("pt-BR");
  const visibleJobs = jobs.filter(
    (job) =>
      !term ||
      `${job.client_name} ${job.work_order} ${job.description}`
        .toLocaleLowerCase("pt-BR")
        .includes(term),
  );
  const workerOptions = Array.from(new Set(jobs.flatMap(workerList))).sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
  const dashboardJobs = visibleJobs.filter(
    (job) =>
      isInDashboardPeriod(job, dashboardPeriod) &&
      (dashboardStage === "todos" || job.stage === dashboardStage) &&
      (dashboardWorker === "todos" || workerList(job).includes(dashboardWorker)),
  );
  const today = isoDate(new Date());
  const todayJobs = jobs.filter((job) => job.due_date === today && job.stage !== "concluido");
  const overdueJobs = jobs.filter(isOverdue);
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });
  const completedThisWeek = jobs.filter(
    (job) =>
      job.stage === "concluido" &&
      isWithinInterval(new Date(job.updated_at), { start: weekStart, end: weekEnd }),
  );
  const searchControl = (
    <div className="relative my-5 max-w-sm">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        aria-label="Buscar cliente, OS ou serviço"
        className="pl-9"
        placeholder="Buscar cliente, OS ou serviço"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-7">
          <BrandMark />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm">
              <Link to="/">Ver agenda</Link>
            </Button>
            <Button variant="ghost" size="icon" title="Sair" aria-label="Sair" onClick={signOut}>
              <LogOut />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-7">
        <div className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-primary">
              <ClipboardList className="size-4" /> Gestão da produção
            </p>
            <h1 className="font-display text-3xl font-extrabold">Área dos gestores</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Endereços e pagamentos aparecem somente nesta área.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="h-11" onClick={openNew}>
              <Plus /> Novo serviço
            </Button>
            <Button asChild variant="outline" className="h-11" disabled={reading}>
              <label className="cursor-pointer">
                <Camera /> {reading ? "Lendo OS..." : "Cadastrar por foto da OS"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  disabled={reading}
                  onChange={(e) => { void createFromPhoto(e.target.files); e.target.value = ""; }}
                />
              </label>
            </Button>
          </div>
        </div>
        <Tabs defaultValue="painel" className="mt-6 min-w-0">
          <div className="overflow-x-auto pb-2">
            <TabsList aria-label="Área dos gestores" className="h-12 w-max min-w-full justify-start gap-1 rounded-md sm:min-w-0">
              <TabsTrigger value="painel" className="h-10 gap-2"><ClipboardList className="size-4" />Painel</TabsTrigger>
              <TabsTrigger value="oficina" className="h-10 gap-2"><LayoutGrid className="size-4" />Oficina</TabsTrigger>
              <TabsTrigger value="servicos" className="h-10 gap-2"><Users className="size-4" />Serviços</TabsTrigger>
              <TabsTrigger value="financeiro" className="h-10 gap-2"><Wallet className="size-4" />Financeiro</TabsTrigger>
              <TabsTrigger value="materiais" className="h-10 gap-2"><Layers className="size-4" />Materiais</TabsTrigger>
              <TabsTrigger value="orcamentos" className="h-10 gap-2"><ClipboardList className="size-4" />Orçamentos</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="oficina">
        <WorkshopBoard
          jobs={jobs}
          materials={materials}
          updatingId={updatingStageId}
          onAdvance={updateJobStage}
        />
          </TabsContent>
          <TabsContent value="painel">
            {searchControl}
        <section className="mb-6 border border-border bg-card">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase text-primary">
                <ClipboardList className="size-4" /> Painel de produção
              </p>
              <h2 className="mt-1 text-xl font-extrabold">O que precisa ser feito</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Filtre por prazo, etapa ou responsável sem sair da listagem.
              </p>
            </div>
            <span className="text-sm font-bold text-muted-foreground">
              {dashboardJobs.length} OS exibidas
            </span>
          </div>
          <div className="grid gap-px border-b border-border bg-border sm:grid-cols-3">
            <MetricCard label="Para fazer hoje" value={todayJobs.length} tone="green" />
            <MetricCard label="Atrasadas" value={overdueJobs.length} tone="red" />
            <MetricCard
              label="Concluídas na semana"
              value={completedThisWeek.length}
              tone="orange"
            />
          </div>
          <div className="grid gap-4 border-b border-border p-4 lg:grid-cols-[1fr_180px_220px]">
            <div className="flex flex-wrap gap-2">
              {DASHBOARD_PERIODS.map((period) => (
                <Button
                  key={period.value}
                  type="button"
                  size="sm"
                  variant={dashboardPeriod === period.value ? "default" : "outline"}
                  onClick={() => setDashboardPeriod(period.value)}
                >
                  {period.label}
                </Button>
              ))}
            </div>
            <Select
              value={dashboardStage}
              onValueChange={(value) => setDashboardStage(value as DashboardStage)}
            >
              <SelectTrigger aria-label="Filtrar por etapa">
                <SelectValue placeholder="Etapa" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas as etapas</SelectItem>
                {STAGES.map((stage) => (
                  <SelectItem key={stage.value} value={stage.value}>
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={dashboardWorker} onValueChange={setDashboardWorker}>
              <SelectTrigger aria-label="Filtrar por funcionário">
                <SelectValue placeholder="Funcionário" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os funcionários</SelectItem>
                {workerOptions.map((worker) => (
                  <SelectItem key={worker} value={worker}>
                    {worker}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-muted text-xs font-bold uppercase text-muted-foreground">
                <tr>
                  {["Prazo", "OS", "Cliente", "Serviço", "Etapa", "Responsável", "Ações"].map(
                    (label) => (
                      <th key={label} scope="col" className="border-b border-border px-4 py-3">
                        {label}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {dashboardJobs.map((job) => {
                  const nextStage = NEXT_STAGE[job.stage];
                  const overdue = isOverdue(job);
                  return (
                    <tr
                      key={job.id}
                      className="border-b border-border last:border-0 hover:bg-muted/60"
                    >
                      <td
                        className={`whitespace-nowrap px-4 py-3 font-bold ${overdue ? "text-destructive" : ""}`}
                      >
                        {format(new Date(`${job.due_date}T12:00:00`), "dd/MM/yyyy")}
                        {overdue && <span className="ml-2 text-xs">atrasada</span>}
                      </td>
                      <td className="px-4 py-3 font-mono">{job.work_order}</td>
                      <td className="px-4 py-3 font-bold">{job.client_name}</td>
                      <td className="max-w-64 px-4 py-3 text-muted-foreground">
                        {job.description}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`border px-2 py-1 text-xs font-bold ${STAGE_BADGE[job.stage]}`}
                        >
                          {STAGE_LABELS[job.stage]}
                        </span>
                      </td>
                      <td className="max-w-48 px-4 py-3 text-xs text-muted-foreground">
                        {workersForStage(job) || "Não definido"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-1">
                          {job.phone && job.phone.replace(/\D/g, "").length >= 8 && (
                            <Button
                              asChild
                              size="sm"
                              variant="ghost"
                              title="Avisar cliente no WhatsApp"
                              className="text-stage-concluido-text"
                            >
                              <a
                                aria-label={`WhatsApp do cliente da OS ${job.work_order}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                href={(() => {
                                  let d = job.phone.replace(/\D/g, "");
                                  if (!d.startsWith("55")) d = `55${d}`;
                                  const status: Record<string, string> = {
                                    aguardando: "foi recebido e está na fila de produção",
                                    corte: "está na fase de corte",
                                    acabamento: "está na fase de acabamento",
                                    instalacao: "está pronto e na fase de instalação",
                                    concluido: "foi concluído",
                                  };
                                  const msg = `Olá ${job.client_name}! Aqui é da Marmoraria Forte. Seu pedido (OS ${job.work_order}) ${status[job.stage] ?? "está em andamento"}. Qualquer dúvida, estamos à disposição!`;
                                  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
                                })()}
                              >
                                <MessageCircle />
                              </a>
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            title="Editar equipe e detalhes"
                            aria-label={`Editar equipe da OS ${job.work_order}`}
                            onClick={() => openEdit(job)}
                          >
                            <Pencil />
                          </Button>
                          {nextStage && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              title={
                                nextStage === "concluido"
                                  ? "Marcar como concluído"
                                  : "Avançar etapa"
                              }
                              aria-label={
                                nextStage === "concluido"
                                  ? "Marcar como concluído"
                                  : "Avançar etapa"
                              }
                              disabled={updatingStageId === job.id}
                              onClick={() => updateJobStage(job, nextStage)}
                            >
                              {nextStage === "concluido" ? <CheckCircle2 /> : <ArrowRight />}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {dashboardJobs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                      Nenhuma OS encontrada para estes filtros.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
          </TabsContent>
          <TabsContent value="financeiro" forceMount className="data-[state=inactive]:hidden">
            <FinancialEditor jobs={jobs} />
          </TabsContent>
          <TabsContent value="orcamentos" forceMount className="data-[state=inactive]:hidden">
            <QuoteEditor materials={materials} onCreateService={(draft) => {
              openNew();
              setForm((current) => ({ ...current, ...draft }));
            }} />
          </TabsContent>
          <TabsContent value="materiais" forceMount className="data-[state=inactive]:hidden">
            <MaterialsEditor materials={materials} onSaved={loadMaterials} inline />
          </TabsContent>
          <TabsContent value="servicos">
            <h2 className="mt-4 font-display text-xl font-extrabold">Serviços cadastrados</h2>
            {searchControl}
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-muted text-xs font-bold uppercase text-muted-foreground">
              <tr>
                {["Cliente", "OS", "Serviço", "Material", "Prazo", "Etapa", "Equipe", ""].map(
                  (label, index) => (
                    <th key={index} scope="col" className="border-b border-border px-4 py-3">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visibleJobs.map((job) => (
                <tr key={job.id} className="border-b border-border last:border-0 hover:bg-muted/60">
                  <td className="px-4 py-4 font-bold">{job.client_name}</td>
                  <td className="px-4 py-4 font-mono">{job.work_order}</td>
                  <td className="max-w-80 px-4 py-4 text-muted-foreground">{job.description}</td>
                  <td className="max-w-60 px-4 py-4">
                    {materials.find((material) => material.id === job.material_id)?.name || "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    {format(new Date(`${job.due_date}T12:00:00`), "dd/MM/yyyy")}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <span
                      className={`border px-2 py-1 text-xs font-bold ${STAGE_BADGE[job.stage]}`}
                    >
                      {STAGE_LABELS[job.stage]}
                    </span>
                    <StageTimes job={job} />
                  </td>
                  <td className="min-w-56 px-4 py-4 text-xs text-muted-foreground">
                    <div>
                      <strong className="text-foreground">Corte:</strong>{" "}
                      {job.cutting_workers || "—"}
                    </div>
                    <div>
                      <strong className="text-foreground">Acab.:</strong>{" "}
                      {job.finishing_workers || "—"}
                    </div>
                    <div>
                      <strong className="text-foreground">Inst.:</strong>{" "}
                      {job.installation_workers || "—"}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar serviço"
                      aria-label={`Editar ${job.client_name}`}
                      onClick={() => openEdit(job)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Imprimir OS"
                      aria-label={`Imprimir OS ${job.work_order}`}
                      onClick={() =>
                        printWorkOrder(
                          job,
                          materials.find((material) => material.id === job.material_id)?.name ||
                            "",
                        )
                      }
                    >
                      <Printer />
                    </Button>
                  </td>
                </tr>
              ))}
              {visibleJobs.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center text-muted-foreground">
                    Nenhum serviço cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar serviço" : "Novo serviço"}</DialogTitle>
            <DialogDescription>
              Preencha os dados da ordem de serviço e do prazo de produção.
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={saveJob}>
            <Field label="Cliente" uncertain={uncertain.includes("client_name")} required>
              <Input
                required
                maxLength={120}
                value={form.client_name}
                onChange={(e) => updateField("client_name", e.target.value)}
              />
            </Field>
            <Field label="OS" uncertain={uncertain.includes("work_order")} required>
              <Input
                required
                maxLength={30}
                value={form.work_order}
                onChange={(e) => updateField("work_order", e.target.value)}
              />
              {duplicateJob && (
                <div role="alert" className="mt-2 space-y-2 border-l-4 border-destructive bg-destructive/10 p-3 text-sm">
                  <p className="font-medium">
                    A OS {duplicateJob.work_order} já está cadastrada para {duplicateJob.client_name} ({STAGE_LABELS[duplicateJob.stage]}).
                  </p>
                  <Button type="button" size="sm" variant="outline" onClick={() => openEdit(duplicateJob)}>
                    Abrir serviço existente
                  </Button>
                </div>
              )}
            </Field>
            <Field label="O que é" uncertain={uncertain.includes("description")} required className="sm:col-span-2">
              <Input
                required
                maxLength={300}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
              />
            </Field>
            <Field label="Tipo de serviço">
              <Select
                value={form.job_kind}
                onValueChange={(value) => updateField("job_kind", value as "obra" | "rapido")}
              >
                <SelectTrigger aria-label="Tipo de serviço">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="obra">Obra (cozinha, banheiro, escada...)</SelectItem>
                  <SelectItem value="rapido">Serviço rápido (soleira, peitoril, corte)</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Material" uncertain={uncertain.includes("material_id")}>
              <Select
                value={form.material_id || "none"}
                onValueChange={(value) => updateField("material_id", value === "none" ? "" : value)}
              >
                <SelectTrigger aria-label="Material">
                  <SelectValue placeholder="Selecionar material" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Não informado</SelectItem>
                  {materials.map((material) => (
                    <SelectItem key={material.id} value={material.id}>
                      {material.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-end">
              <MaterialsEditor materials={materials} onSaved={loadMaterials} />
            </div>
            <Field label="Data inicial" required>
              <Input
                required
                type="date"
                value={form.start_date}
                onChange={(e) => { const v = e.target.value; updateField("start_date", v); if (v && !editingId) updateField("due_date", deliveryDate(v)); }}
              />
            </Field>
            <Field label="Prazo de entrega" uncertain={uncertain.includes("due_date")} required>
              <Input
                required
                min={form.start_date}
                type="date"
                value={form.due_date}
                onChange={(e) => updateField("due_date", e.target.value)}
              />
            </Field>
            <Field label="Etapa" required>
              <Select
                value={form.stage}
                onValueChange={(value) => updateField("stage", value as ProductionStage)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Vendedor" uncertain={uncertain.includes("seller")} required>
              <Input
                required
                maxLength={100}
                value={form.seller}
                onChange={(e) => updateField("seller", e.target.value)}
              />
            </Field>
            <div className="grid gap-3 border border-border bg-muted/30 p-3 sm:col-span-2 sm:grid-cols-3">
              <div className="flex items-center gap-2 text-sm font-bold sm:col-span-3">
                <Users className="size-4 text-primary" /> Equipe responsável por etapa
              </div>
              {(Object.keys(WORKER_LABELS) as WorkerField[]).map((field) => (
                <WorkerAssignments
                  key={field}
                  label={WORKER_LABELS[field]}
                  value={form[field]}
                  options={DEFAULT_WORKERS[field]}
                  onChange={(value) => updateField(field, value)}
                />
              ))}
              <p className="text-xs text-muted-foreground sm:col-span-3">
                Toque nos nomes para selecionar ou escreva outros funcionários separados por
                vírgula.
              </p>
            </div>
            <Field label="Endereço" uncertain={uncertain.includes("address")} className="sm:col-span-2">
              <Input
                maxLength={300}
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
              />
            </Field>
            <Field label="Telefone" uncertain={uncertain.includes("phone")}>
              <Input
                maxLength={30}
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
              />
            </Field>
            <Field label="Valor total" uncertain={uncertain.includes("total_amount")}>
              <Input
                inputMode="decimal"
                placeholder="0,00"
                value={form.total_amount}
                onChange={(e) => updateField("total_amount", e.target.value)}
              />
            </Field>
            <Field label="Forma de pagamento" uncertain={uncertain.includes("payment_details")} className="sm:col-span-2">
              <Textarea
                maxLength={500}
                value={form.payment_details}
                onChange={(e) => updateField("payment_details", e.target.value)}
              />
            </Field>
            <Field label="Observações" uncertain={uncertain.includes("notes")} className="sm:col-span-2">
              <Textarea
                maxLength={1000}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
              />
            </Field>
            <Field label="Foto da OS — Frente">
              <Input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {photoFile
                  ? `Nova foto: ${photoFile.name}`
                  : form.photo_url
                    ? "Frente já anexada. Escolha outra para substituir."
                    : "Tire uma foto ou escolha da galeria."}
              </p>
            </Field>
            <Field label="Foto da OS — Verso">
              <Input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setPhotoBackFile(e.target.files?.[0] ?? null)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {photoBackFile
                  ? `Nova foto: ${photoBackFile.name}`
                  : form.photo_back_url
                    ? "Verso já anexado. Escolha outra para substituir."
                    : "Opcional."}
              </p>
            </Field>
            {editingId && (form.photo_url || form.photo_back_url) && (
              <div className="grid gap-2 border border-border bg-muted/40 p-3 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="flex items-center gap-2">
                    <Sparkles className="size-4 text-primary" /> Resumo da OS (materiais, medidas,
                    observações)
                  </Label>
                  <span
                    className={`text-xs font-bold ${summaryPublished ? "text-stage-concluido" : "text-muted-foreground"}`}
                  >
                    {summaryPublished ? "Visível para a equipe" : "Oculto da equipe"}
                  </span>
                </div>
                <Textarea
                  rows={8}
                  maxLength={3000}
                  placeholder="Toque em “Gerar com IA” para ler a frente e o verso."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Confira o texto antes de aprovar. A equipe só vê o resumo depois da sua aprovação.
                </p>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={generating}
                    onClick={generateSummary}
                  >
                    <Sparkles /> {generating ? "Lendo a OS..." : "Gerar com IA"}
                  </Button>
                  {summaryPublished && (
                    <Button type="button" variant="ghost" onClick={() => publishSummary(false)}>
                      Ocultar
                    </Button>
                  )}
                  <Button
                    type="button"
                    disabled={!summary.trim()}
                    onClick={() => publishSummary(true)}
                  >
                    <CheckCircle2 /> Aprovar e mostrar
                  </Button>
                </div>
              </div>
            )}
            {uncertain.length > 0 && (
              <label className="flex items-start gap-3 border-l-4 border-destructive bg-destructive/10 p-4 text-sm font-medium sm:col-span-2">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 accent-destructive"
                  checked={uncertainConfirmed}
                  onChange={(e) => setUncertainConfirmed(e.target.checked)}
                />
                <span>
                  A leitura da foto não teve certeza de {uncertain.length} campo(s) destacado(s) em vermelho.
                  Confirmo que conferi e corrigi esses campos.
                </span>
              </label>
            )}
            <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button disabled={saving || Boolean(duplicateJob) || (uncertain.length > 0 && !uncertainConfirmed)} type="submit">
                {saving ? "Salvando..." : "Salvar serviço"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MetricCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "green" | "red" | "orange";
}) {
  const toneClass = {
    green: "border-l-stage-concluido bg-stage-concluido/10 text-stage-concluido-text",
    red: "border-l-destructive bg-destructive/10 text-destructive",
    orange: "border-l-primary bg-primary/10 text-primary",
  }[tone];

  return (
    <div className={`border-l-4 p-4 ${toneClass}`}>
      <p className="text-xs font-bold uppercase">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

function WorkerAssignments({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  const selected = value
    .split(",")
    .map((worker) => worker.trim())
    .filter(Boolean);

  function toggle(worker: string) {
    const next = selected.includes(worker)
      ? selected.filter((item) => item !== worker)
      : [...selected, worker];
    onChange(next.join(", "));
  }

  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((worker) => (
          <Button
            key={worker}
            type="button"
            size="sm"
            variant={selected.includes(worker) ? "default" : "outline"}
            onClick={() => toggle(worker)}
          >
            {worker}
          </Button>
        ))}
      </div>
      <Input
        aria-label={`Funcionários de ${label}`}
        placeholder="Outros nomes"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function Field({
  label,
  required,
  uncertain,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  uncertain?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn(className, uncertain && "border-l-4 border-destructive bg-destructive/10 p-2")}>
      <Label className="mb-2 block">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {uncertain && <p className="mt-1 text-xs font-bold text-destructive">Leitura incerta — confira este campo.</p>}
    </div>
  );
}

function StageTimes({ job }: { job: ProductionJob }) {
  const fmt = (v: string | null) => (v ? format(new Date(v), "dd/MM/yyyy 'às' HH'h'mm") : null);
  const rows: [string, string | null, string | null][] = [
    ["Corte", job.corte_started_at, job.corte_finished_at],
    ["Acabamento", job.acabamento_started_at, job.acabamento_finished_at],
    ["Instalação", job.instalacao_started_at, job.instalacao_finished_at],
  ];
  const shown = rows.filter(([, s, f]) => s || f);
  if (!shown.length) return null;
  const totals = shown
    .filter(([, s, f]) => s && f)
    .map(([label, s, f]) => `${label}: ${formatDuration(s!, f!)}`);
  return (
    <ul className="mt-2 space-y-0.5 text-[11px] leading-tight text-muted-foreground">
      {shown.map(([label, s, f]) => (
        <li key={label}>
          {s && (
            <div>
              <strong className="text-foreground">{label}</strong> iniciado {fmt(s)}
            </div>
          )}
          {f && <div>{label} encerrado {fmt(f)}</div>}
        </li>
      ))}
      {totals.length > 0 && (
        <li className="pt-1 font-bold text-foreground">⏱ {totals.join(" | ")}</li>
      )}
    </ul>
  );
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function printWorkOrder(job: ProductionJob, materialName: string) {
  const win = window.open("", "_blank");
  if (!win) {
    toast.error("Permita janelas pop-up para imprimir a OS.");
    return;
  }
  const e = (v: string | null | undefined) => escapeHtml(v || "—");
  const date = (v: string) => format(new Date(`${v}T12:00:00`), "dd/MM/yyyy");
  const row = (label: string, value: string) =>
    `<tr><th>${label}</th><td>${value}</td></tr>`;
  win.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>OS ${e(job.work_order)}</title>
<style>
@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;color:#111;font-size:13px}
h1{font-size:22px;margin:0}h2{font-size:15px;margin:18px 0 6px;border-bottom:2px solid #111;padding-bottom:3px}
.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #111;padding-bottom:8px}
.os{font-size:26px;font-weight:bold}table{width:100%;border-collapse:collapse}
th,td{border:1px solid #999;padding:6px 8px;text-align:left;vertical-align:top}th{width:28%;background:#eee}
pre{white-space:pre-wrap;font-family:inherit;border:1px solid #999;padding:8px;min-height:60px;margin:0}
.sign{margin-top:40px;display:flex;gap:40px}.sign div{flex:1;border-top:1px solid #111;padding-top:4px;text-align:center}
</style></head><body>
<div class="top"><div><h1>MARMORARIA FORTE</h1><div>Ordem de Serviço</div></div><div class="os">OS ${e(job.work_order)}</div></div>
<h2>Serviço</h2><table>
${row("Cliente", e(job.client_name))}
${row("O que é", e(job.description))}
${row("Material", e(materialName))}
${row("Endereço", e(job.address))}
${row("Início", date(job.start_date))}
${row("Entrega", date(job.due_date))}
${row("Etapa atual", e(STAGE_LABELS[job.stage]))}
${row("Vendedor", e(job.seller))}
</table>
<h2>Equipe</h2><table>
${row("Corte", e(job.cutting_workers))}
${row("Acabamento", e(job.finishing_workers))}
${row("Instalação", e(job.installation_workers))}
</table>
<h2>Medidas e observações</h2><pre>${e(job.photo_summary ?? job.photo_summary_draft)}</pre>
<h2>Anotações</h2><pre>${e(job.notes)}</pre>
<div class="sign"><div>Responsável</div><div>Cliente</div></div>
<script>window.onload=function(){window.print()}</script>
</body></html>`);
  win.document.close();
}
