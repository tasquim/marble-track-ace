import { useEffect, useMemo, useState, type FormEvent } from "react";
import { format } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { ProductionJob } from "@/lib/production";

type FinancialEntry = Database["public"]["Tables"]["financial_entries"]["Row"];
type EntryType = Database["public"]["Enums"]["financial_entry_type"];
type EntryForm = {
  entry_type: EntryType;
  description: string;
  amount: string;
  entry_date: string;
  category: string;
  production_job_id: string;
  notes: string;
};

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const currentMonth = () => format(new Date(), "yyyy-MM");
const today = () => format(new Date(), "yyyy-MM-dd");
const emptyForm = (): EntryForm => ({
  entry_type: "entrada",
  description: "",
  amount: "",
  entry_date: today(),
  category: "",
  production_job_id: "",
  notes: "",
});

export function FinancialEditor({ jobs }: { jobs: ProductionJob[] }) {
  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [period, setPeriod] = useState(currentMonth);
  const [typeFilter, setTypeFilter] = useState<"todos" | EntryType>("todos");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EntryForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadEntries() {
    const { data, error } = await supabase
      .from("financial_entries")
      .select("*")
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) toast.error("Não foi possível carregar o caixa.");
    else setEntries(data ?? []);
  }

  useEffect(() => {
    void loadEntries();
  }, []);

  const visibleEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          entry.entry_date.startsWith(period) &&
          (typeFilter === "todos" || entry.entry_type === typeFilter),
      ),
    [entries, period, typeFilter],
  );
  const totals = useMemo(
    () =>
      visibleEntries.reduce(
        (result, entry) => {
          if (entry.entry_type === "entrada") result.entradas += Number(entry.amount);
          else result.saidas += Number(entry.amount);
          return result;
        },
        { entradas: 0, saidas: 0 },
      ),
    [visibleEntries],
  );
  const balance = totals.entradas - totals.saidas;

  function openNew() {
    setEditingId(null);
    setForm(emptyForm());
    setOpen(true);
  }
  function openEdit(entry: FinancialEntry) {
    setEditingId(entry.id);
    setForm({
      entry_type: entry.entry_type,
      description: entry.description,
      amount: String(entry.amount),
      entry_date: entry.entry_date,
      category: entry.category ?? "",
      production_job_id: entry.production_job_id ?? "",
      notes: entry.notes ?? "",
    });
    setOpen(true);
  }
  function updateField<K extends keyof EntryForm>(key: K, value: EntryForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveEntry(event: FormEvent) {
    event.preventDefault();
    const amount = Number(form.amount.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Informe um valor maior que zero.");
      return;
    }
    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setSaving(false);
      toast.error("Sua sessão expirou. Entre novamente.");
      return;
    }
    const payload = {
      entry_type: form.entry_type,
      description: form.description.trim(),
      amount,
      entry_date: form.entry_date,
      category: form.category.trim() || null,
      production_job_id: form.production_job_id || null,
      notes: form.notes.trim() || null,
    };
    const result = editingId
      ? await supabase.from("financial_entries").update(payload).eq("id", editingId)
      : await supabase
          .from("financial_entries")
          .insert({ ...payload, created_by: userData.user.id });
    setSaving(false);
    if (result.error) {
      toast.error("Não foi possível salvar o lançamento.");
      return;
    }
    toast.success(editingId ? "Lançamento atualizado." : "Lançamento adicionado.");
    setOpen(false);
    await loadEntries();
  }

  async function deleteEntry(entry: FinancialEntry) {
    if (!window.confirm(`Excluir o lançamento “${entry.description}”?`)) return;
    const { error } = await supabase.from("financial_entries").delete().eq("id", entry.id);
    if (error) toast.error("Não foi possível excluir o lançamento.");
    else {
      toast.success("Lançamento excluído.");
      await loadEntries();
    }
  }

  function jobLabel(jobId: string | null) {
    if (!jobId) return "Sem OS vinculada";
    const job = jobs.find((item) => item.id === jobId);
    return job ? `OS ${job.work_order} · ${job.client_name}` : "OS não encontrada";
  }

  return (
    <section className="mt-8 border border-border bg-card">
      <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase text-primary">
            <Wallet className="size-4" /> Controle financeiro
          </p>
          <h2 className="mt-1 font-display text-xl font-extrabold">Entradas e saídas</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Lance recebimentos, compras e despesas vinculadas às ordens de serviço.
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus /> Novo lançamento
        </Button>
      </div>
      <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-3 sm:p-5">
        <div className="border-l-4 border-stage-concluido bg-stage-concluido/10 p-3">
          <p className="text-xs font-bold uppercase text-muted-foreground">Entradas no período</p>
          <p className="mt-1 font-display text-xl font-extrabold text-stage-concluido">
            {money.format(totals.entradas)}
          </p>
        </div>
        <div className="border-l-4 border-destructive bg-destructive/10 p-3">
          <p className="text-xs font-bold uppercase text-muted-foreground">Saídas no período</p>
          <p className="mt-1 font-display text-xl font-extrabold text-destructive">
            {money.format(totals.saidas)}
          </p>
        </div>
        <div
          className={`border-l-4 p-3 ${balance >= 0 ? "border-primary bg-primary/10" : "border-destructive bg-destructive/10"}`}
        >
          <p className="text-xs font-bold uppercase text-muted-foreground">Saldo do período</p>
          <p
            className={`mt-1 font-display text-xl font-extrabold ${balance >= 0 ? "text-primary" : "text-destructive"}`}
          >
            {money.format(balance)}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-end sm:p-5">
        <div>
          <Label className="mb-2 block text-xs uppercase">Período</Label>
          <Input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} />
        </div>
        <div>
          <Label className="mb-2 block text-xs uppercase">Tipo</Label>
          <Select
            value={typeFilter}
            onValueChange={(value) => setTypeFilter(value as "todos" | EntryType)}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="entrada">Entradas</SelectItem>
              <SelectItem value="saida">Saídas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground sm:pb-2">
          {visibleEntries.length} {visibleEntries.length === 1 ? "lançamento" : "lançamentos"}{" "}
          exibidos
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-muted text-xs font-bold uppercase text-muted-foreground">
            <tr>
              {["Data", "Tipo", "Descrição", "OS", "Categoria", "Valor", ""].map((label) => (
                <th key={label} scope="col" className="border-b border-border px-4 py-3">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleEntries.map((entry) => (
              <tr key={entry.id} className="border-b border-border last:border-0 hover:bg-muted/60">
                <td className="whitespace-nowrap px-4 py-3">
                  {format(new Date(`${entry.entry_date}T12:00:00`), "dd/MM/yyyy")}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1 border px-2 py-1 text-xs font-bold ${entry.entry_type === "entrada" ? "border-stage-concluido/40 bg-stage-concluido/15 text-stage-concluido" : "border-destructive/40 bg-destructive/10 text-destructive"}`}
                  >
                    {entry.entry_type === "entrada" ? (
                      <ArrowUpRight className="size-3" />
                    ) : (
                      <ArrowDownLeft className="size-3" />
                    )}
                    {entry.entry_type === "entrada" ? "Entrada" : "Saída"}
                  </span>
                </td>
                <td className="max-w-64 px-4 py-3 font-semibold">
                  {entry.description}
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {entry.notes || ""}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">{jobLabel(entry.production_job_id)}</td>
                <td className="px-4 py-3 text-muted-foreground">{entry.category || "—"}</td>
                <td
                  className={`whitespace-nowrap px-4 py-3 font-bold ${entry.entry_type === "entrada" ? "text-stage-concluido" : "text-destructive"}`}
                >
                  {entry.entry_type === "entrada" ? "+" : "−"} {money.format(Number(entry.amount))}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Editar lançamento"
                    aria-label={`Editar ${entry.description}`}
                    onClick={() => openEdit(entry)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Excluir lançamento"
                    aria-label={`Excluir ${entry.description}`}
                    onClick={() => void deleteEntry(entry)}
                  >
                    <Trash2 />
                  </Button>
                </td>
              </tr>
            ))}
            {visibleEntries.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                  Nenhum lançamento neste período.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar lançamento" : "Novo lançamento"}</DialogTitle>
            <DialogDescription>
              Registre uma entrada ou saída e, se quiser, vincule à ordem de serviço.
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={saveEntry}>
            <div>
              <Label className="mb-2 block">Tipo *</Label>
              <Select
                value={form.entry_type}
                onValueChange={(value) => updateField("entry_type", value as EntryType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entrada">Entrada — recebimento</SelectItem>
                  <SelectItem value="saida">Saída — despesa</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2 block">Data *</Label>
              <Input
                required
                type="date"
                value={form.entry_date}
                onChange={(event) => updateField("entry_date", event.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-2 block">Descrição *</Label>
              <Input
                required
                maxLength={200}
                placeholder="Ex.: Sinal do cliente ou compra de chapa"
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
              />
            </div>
            <div>
              <Label className="mb-2 block">Valor *</Label>
              <Input
                required
                min="0.01"
                step="0.01"
                inputMode="decimal"
                placeholder="0,00"
                value={form.amount}
                onChange={(event) => updateField("amount", event.target.value)}
              />
            </div>
            <div>
              <Label className="mb-2 block">Categoria</Label>
              <Input
                maxLength={80}
                placeholder="Ex.: Material, frete, sinal"
                value={form.category}
                onChange={(event) => updateField("category", event.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-2 block">Vincular à OS</Label>
              <Select
                value={form.production_job_id || "none"}
                onValueChange={(value) =>
                  updateField("production_job_id", value === "none" ? "" : value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sem OS vinculada" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem OS vinculada</SelectItem>
                  {jobs.map((job) => (
                    <SelectItem key={job.id} value={job.id}>
                      OS {job.work_order} · {job.client_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-2 block">Observações</Label>
              <Textarea
                maxLength={500}
                placeholder="Detalhes opcionais do lançamento"
                value={form.notes}
                onChange={(event) => updateField("notes", event.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar lançamento"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
