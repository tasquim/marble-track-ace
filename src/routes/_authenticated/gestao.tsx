import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { format } from "date-fns";
import { ClipboardList, LogOut, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { isoDate, STAGES, STAGE_LABELS, type ProductionJob, type ProductionStage } from "@/lib/production";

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
  client_name: string; work_order: string; description: string; seller: string;
  start_date: string; due_date: string; stage: ProductionStage; address: string;
  payment_details: string; total_amount: string; phone: string; notes: string;
};

const emptyForm = (): JobForm => {
  const today = isoDate(new Date());
  return { client_name: "", work_order: "", description: "", seller: "", start_date: today, due_date: today, stage: "aguardando", address: "", payment_details: "", total_amount: "", phone: "", notes: "" };
};

function ManagementPage() {
  const navigate = useNavigate();
  const { queryClient } = Route.useRouteContext();
  const [jobs, setJobs] = useState<ProductionJob[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JobForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadJobs() {
    const { data, error } = await supabase.from("production_jobs").select("*").order("due_date");
    if (error) toast.error("Não foi possível carregar as produções.");
    else setJobs(data ?? []);
  }

  useEffect(() => { void loadJobs(); }, []);

  function openNew() { setEditingId(null); setForm(emptyForm()); setOpen(true); }
  function openEdit(job: ProductionJob) {
    setEditingId(job.id);
    setForm({
      client_name: job.client_name, work_order: job.work_order, description: job.description,
      seller: job.seller, start_date: job.start_date, due_date: job.due_date, stage: job.stage,
      address: job.address ?? "", payment_details: job.payment_details ?? "",
      total_amount: job.total_amount?.toString() ?? "", phone: job.phone ?? "", notes: job.notes ?? "",
    });
    setOpen(true);
  }

  function updateField<K extends keyof JobForm>(key: K, value: JobForm[K]) { setForm((current) => ({ ...current, [key]: value })); }

  async function saveJob(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) { setSaving(false); await navigate({ to: "/auth" }); return; }
    const payload = {
      client_name: form.client_name.trim(), work_order: form.work_order.trim(), description: form.description.trim(),
      seller: form.seller.trim(), start_date: form.start_date, due_date: form.due_date, stage: form.stage,
      address: form.address.trim() || null, payment_details: form.payment_details.trim() || null,
      total_amount: form.total_amount ? Number(form.total_amount.replace(",", ".")) : null,
      phone: form.phone.trim() || null, notes: form.notes.trim() || null,
    };
    const result = editingId
      ? await supabase.from("production_jobs").update(payload).eq("id", editingId)
      : await supabase.from("production_jobs").insert({ ...payload, created_by: user.id });
    setSaving(false);
    if (result.error) { toast.error(result.error.code === "23505" ? "Essa OS já está cadastrada." : "Não foi possível salvar o serviço."); return; }
    toast.success(editingId ? "Serviço atualizado." : "Serviço cadastrado.");
    setOpen(false);
    await loadJobs();
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const term = search.trim().toLocaleLowerCase("pt-BR");
  const visibleJobs = jobs.filter((job) => !term || `${job.client_name} ${job.work_order} ${job.description}`.toLocaleLowerCase("pt-BR").includes(term));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-7"><BrandMark /><div className="flex items-center gap-2"><Button asChild variant="outline" size="sm"><Link to="/">Ver agenda</Link></Button><Button variant="ghost" size="icon" title="Sair" aria-label="Sair" onClick={signOut}><LogOut /></Button></div></div></header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-7">
        <div className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-primary"><ClipboardList className="size-4" /> Gestão da produção</p><h1 className="font-display text-3xl font-extrabold">Serviços cadastrados</h1><p className="mt-2 text-sm text-muted-foreground">Endereços e pagamentos aparecem somente nesta área.</p></div>
          <Button className="h-11" onClick={openNew}><Plus /> Novo serviço</Button>
        </div>
        <div className="relative my-6 max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar cliente, OS ou serviço" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <div className="hidden grid-cols-[1fr_110px_1.4fr_130px_130px_44px] gap-4 border-b border-border bg-muted px-4 py-3 text-xs font-bold uppercase text-muted-foreground md:grid"><span>Cliente</span><span>OS</span><span>Serviço</span><span>Prazo</span><span>Etapa</span><span /></div>
          {visibleJobs.map((job) => (
            <div key={job.id} className="grid gap-3 border-b border-border px-4 py-4 last:border-0 md:grid-cols-[1fr_110px_1.4fr_130px_130px_44px] md:items-center md:gap-4">
              <div><strong className="text-sm">{job.client_name}</strong><p className="mt-1 text-xs text-muted-foreground md:hidden">OS {job.work_order}</p></div>
              <span className="hidden text-sm md:block">{job.work_order}</span><span className="text-sm text-muted-foreground">{job.description}</span><span className="text-sm">{format(new Date(`${job.due_date}T12:00:00`), "dd/MM/yyyy")}</span><span className="text-xs font-bold uppercase text-primary">{STAGE_LABELS[job.stage]}</span>
              <Button variant="ghost" size="icon" title="Editar serviço" aria-label={`Editar ${job.client_name}`} onClick={() => openEdit(job)}><Pencil /></Button>
            </div>
          ))}
          {visibleJobs.length === 0 && <p className="px-4 py-16 text-center text-sm text-muted-foreground">Nenhum serviço cadastrado.</p>}
        </div>
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>{editingId ? "Editar serviço" : "Novo serviço"}</DialogTitle><DialogDescription>Preencha os dados da ordem de serviço e do prazo de produção.</DialogDescription></DialogHeader>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={saveJob}>
            <Field label="Cliente" required><Input required maxLength={120} value={form.client_name} onChange={(e) => updateField("client_name", e.target.value)} /></Field>
            <Field label="OS" required><Input required maxLength={30} value={form.work_order} onChange={(e) => updateField("work_order", e.target.value)} /></Field>
            <Field label="O que é" required className="sm:col-span-2"><Input required maxLength={300} value={form.description} onChange={(e) => updateField("description", e.target.value)} /></Field>
            <Field label="Data inicial" required><Input required type="date" value={form.start_date} onChange={(e) => updateField("start_date", e.target.value)} /></Field>
            <Field label="Prazo de entrega" required><Input required min={form.start_date} type="date" value={form.due_date} onChange={(e) => updateField("due_date", e.target.value)} /></Field>
            <Field label="Etapa" required><Select value={form.stage} onValueChange={(value) => updateField("stage", value as ProductionStage)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STAGES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Vendedor" required><Input required maxLength={100} value={form.seller} onChange={(e) => updateField("seller", e.target.value)} /></Field>
            <Field label="Endereço" className="sm:col-span-2"><Input maxLength={300} value={form.address} onChange={(e) => updateField("address", e.target.value)} /></Field>
            <Field label="Telefone"><Input maxLength={30} value={form.phone} onChange={(e) => updateField("phone", e.target.value)} /></Field>
            <Field label="Valor total"><Input inputMode="decimal" placeholder="0,00" value={form.total_amount} onChange={(e) => updateField("total_amount", e.target.value)} /></Field>
            <Field label="Forma de pagamento" className="sm:col-span-2"><Textarea maxLength={500} value={form.payment_details} onChange={(e) => updateField("payment_details", e.target.value)} /></Field>
            <Field label="Observações" className="sm:col-span-2"><Textarea maxLength={1000} value={form.notes} onChange={(e) => updateField("notes", e.target.value)} /></Field>
            <div className="mt-2 flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button disabled={saving} type="submit">{saving ? "Salvando..." : "Salvar serviço"}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, required, className, children }: { label: string; required?: boolean; className?: string; children: ReactNode }) {
  return <div className={className}><Label className="mb-2 block">{label}{required && <span className="text-destructive"> *</span>}</Label>{children}</div>;
}