import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  ArrowLeft,
  Plus,
  Save,
  Download,
  MessageCircle,
  FileCheck,
  Pencil,
  Search,
  RefreshCw,
  ChevronRight,
  Ruler,
  UserRound,
  ReceiptText,
  Link2,
  Copy,
  CopyPlus,
  ExternalLink,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { QuoteModelPreview } from "@/components/quote-model-preview";
import { QuoteGallery } from "@/components/quote-gallery";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isAssemblyShape, sideSkirtSegments } from "@/lib/quote-pieces";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import type { Material } from "@/lib/production";
import {
  priceQuote,
  quotePieceNames,
  canHaveSink,
  QUOTE_MODELS,
  type QuoteModel,
  type QuoteParams,
  type ExtraPrice,
} from "@/lib/quote-pricing";
import { useStonePhoto } from "@/hooks/use-stone-photo";
import { stoneReference } from "@/lib/stone-library";
import { QUOTE_PUBLIC_ORIGIN, quoteShareUrl } from "@/lib/shared-quote";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
const Scene = lazy(() => import("@/components/quote-scene"));
type Quote = Database["public"]["Tables"]["quotes"]["Row"];
type PriceResult = ReturnType<typeof priceQuote>;
const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const statuses = ["rascunho", "enviado", "aprovado", "recusado"] as const;
const statusNames = {
  rascunho: "Rascunho",
  enviado: "Enviado",
  aprovado: "Aprovado",
  recusado: "Recusado",
};

function Measure({
  name,
  label,
  value,
  onChange,
  min,
  max,
}: {
  name: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`quote-${name}`} className="text-xs">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={`quote-${name}`}
          type="number"
          min={min}
          max={max}
          step="0.1"
          className="pr-10"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const n = Number(draft);
            const v = Number.isFinite(n) && draft !== "" ? Math.max(min, Math.min(max, n)) : value;
            setDraft(String(v));
            onChange(v);
          }}
        />
        <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-muted-foreground">
          cm
        </span>
      </div>
    </div>
  );
}
export type QuoteServiceDraft = {
  client_name: string;
  phone: string;
  material_id: string;
  description: string;
  total_amount: string;
  notes: string;
};
export function QuoteEditor({
  materials,
  onCreateService,
}: {
  materials: Material[];
  onCreateService: (d: QuoteServiceDraft) => void;
}) {
  const [view, setView] = useState<"list" | "gallery" | "editor">("list"),
    [category, setCategory] = useState("all");
  useEffect(() => {
    if (view === "list") return;
    document.querySelector(".quote-workspace")?.scrollIntoView({ block: "start" });
  }, [view]);
  const [quotes, setQuotes] = useState<Quote[]>([]),
    [extras, setExtras] = useState<ExtraPrice[]>([]),
    [loading, setLoading] = useState(true),
    [query, setQuery] = useState("");
  const [model, setModel] = useState<QuoteModel | null>(null),
    [params, setParams] = useState<QuoteParams | null>(null);
  const [id, setId] = useState<string | null>(null),
    [client, setClient] = useState(""),
    [phone, setPhone] = useState(""),
    [notes, setNotes] = useState(""),
    [materialId, setMaterialId] = useState("");
  const [status, setStatus] = useState("rascunho"),
    [saving, setSaving] = useState(false),
    [snapshot, setSnapshot] = useState<PriceResult | null>(null);
  const [links, setLinks] = useState<Database["public"]["Tables"]["quote_shares"]["Row"][]>([]);
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [linkDialog, setLinkDialog] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null),
    dirty = useRef(false);
  const capture = useCallback((c: HTMLCanvasElement) => {
    canvas.current = c;
  }, []);
  async function load() {
    setLoading(true);
    const [q, e, s] = await Promise.all([
      supabase.from("quotes").select("*").order("updated_at", { ascending: false }),
      supabase.from("quote_extras").select("*").order("name"),
      supabase.from("quote_shares").select("*"),
    ]);
    setLoading(false);
    if (q.error || e.error) {
      toast.error("Não foi possível carregar os orçamentos.");
      return;
    }
    setQuotes(q.data ?? []);
    setExtras(e.data ?? []);
    setLinks(s.data ?? []);
  }
  useEffect(() => {
    void load();
    const refresh = () => {
      void load();
    };
    window.addEventListener("quote-prices-updated", refresh);
    return () => window.removeEventListener("quote-prices-updated", refresh);
  }, []);
  function choose(m: QuoteModel) {
    setModel(m);
    setParams({ ...m.defaults });
    setId(null);
    setLinkToken(null);
    setClient("");
    setPhone("");
    setNotes("");
    setMaterialId(materials[0]?.id ?? "");
    setStatus("rascunho");
    setSnapshot(null);
    dirty.current = false;
    canvas.current = null;
    setView("editor");
  }
  function change<K extends keyof QuoteParams>(key: K, value: QuoteParams[K]) {
    setParams((p) => (p ? { ...p, [key]: value } : p));
    setSnapshot(null);
    dirty.current = true;
  }
  function leave(next: "list" | "gallery") {
    if (dirty.current && !window.confirm("Descartar as alterações não salvas deste orçamento?"))
      return;
    setView(next);
    dirty.current = false;
  }
  function open(q: Quote) {
    const m = QUOTE_MODELS.find((v) => v.id === q.model_id);
    if (!m) {
      toast.error("Modelo indisponível.");
      return false;
    }
    const raw = q.params;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      toast.error("Medidas indisponíveis.");
      return false;
    }
    const parsed = { ...m.defaults };
    for (const k of Object.keys(parsed) as (keyof QuoteParams)[]) {
      const v = raw[k];
      if (typeof v === typeof parsed[k]) Object.assign(parsed, { [k]: v });
    }
    if (m.shape === "U") {
      if (typeof raw["leftReturnLength"] !== "number") parsed.leftReturnLength = parsed.returnLength;
      if (typeof raw["rightReturnLength"] !== "number") parsed.rightReturnLength = parsed.returnLength;
    }
    setModel(m);
    setParams(parsed);
    setId(q.id);
    setLinkToken(links.find((link) => link.quote_id === q.id && link.active)?.token ?? null);
    setClient(q.client_name);
    setPhone(q.phone ?? "");
    setMaterialId(q.material_id ?? "");
    setNotes(q.notes ?? "");
    setStatus(q.status);
    dirty.current = false;
    canvas.current = null;
    const lines = Array.isArray(q.breakdown)
      ? q.breakdown
          .filter(
            (x): x is { [key: string]: Json | undefined } =>
              x !== null && typeof x === "object" && !Array.isArray(x),
          )
          .map((x) => ({
            label: String(x["label"] ?? ""),
            qty: Number(x["qty"] ?? 0),
            unit: String(x["unit"] ?? ""),
            unitPrice: Number(x["unitPrice"] ?? 0),
            total: Number(x["total"] ?? 0),
          }))
      : [];
    setSnapshot({ area: q.area_m2, total: q.total, lines: quotePieceNames(m, lines) });
    setView("editor");
    return true;
  }
  function startCopy() {
    setId(null);
    setLinkToken(null);
    setLinkDialog(false);
    setStatus("rascunho");
    dirty.current = true;
    toast.success("Cópia pronta. Salve para criar o novo orçamento.");
  }
  function duplicateSaved(q: Quote) {
    if (open(q)) startCopy();
  }
  async function deleteQuote(quoteId: string, name: string) {
    if (deleting || saving) return;
    if (!window.confirm(`Excluir o orçamento de ${name}? Esta ação não pode ser desfeita e o link do cliente deixará de funcionar.`)) return;
    setDeleting(quoteId);
    try {
      const { data, error } = await supabase.from("quotes").delete().eq("id", quoteId).select("id").single();
      if (error || !data) {
        toast.error("Não foi possível excluir o orçamento. Tente novamente.");
        return;
      }
      setQuotes((current) => current.filter((q) => q.id !== quoteId));
      setLinks((current) => current.filter((link) => link.quote_id !== quoteId));
      if (id === quoteId) {
        setId(null);
        setLinkToken(null);
        setLinkDialog(false);
        dirty.current = false;
        setView("list");
      }
      toast.success("Orçamento excluído.");
    } catch {
      toast.error("Não foi possível excluir o orçamento. Tente novamente.");
    } finally {
      setDeleting(null);
    }
  }
  const material = materials.find((m) => m.id === materialId);
  const stonePhoto = useStonePhoto(
    material?.slab_photo,
    material?.name ?? "",
    material?.stone_reference,
  );
  const defaultReference = Boolean(
    material && !material.slab_photo && !material.stone_reference && stoneReference(material.name),
  );
  const result =
    snapshot ??
    (model && params
      ? priceQuote(model, params, material?.price_per_m2 ?? 0, extras)
      : { area: 0, lines: [], total: 0 });
  const unpriced = !material || result.lines.some((l) => l.unitPrice <= 0);
  const description =
    model && params
      ? `${model.name} — ${material?.name ?? "Material não selecionado"}\n${params.length} × ${params.depth} cm · espessura ${params.thickness} cm${model.bathroom ? ` · ${params.sink === "corrida" ? "cuba corrida" : `${params.sinkCount ?? 1} cuba(s)`}` : ""}${model.shape === "U" ? ` · retorno esquerdo ${params.leftReturnLength ?? params.returnLength} cm · retorno direito ${params.rightReturnLength ?? params.returnLength} cm` : ["L", "acoplada"].includes(model.shape) ? ` · ${model.shape === "acoplada" ? "mesa acoplada" : "retorno"} ${params.returnLength} cm` : ""}${["nicho", "mesa", "churrasqueira", "torre", "piano", "piano-duplo", "cascata", "prateleira", "degrau", "degrau-duplo", "acoplada", "gabinete"].includes(model.shape) ? ` · altura ${params.height ?? 80} cm` : ""}${model.shape === "escada" ? ` · ${params.steps ?? 4} degraus · altura por degrau ${params.height ?? 17} cm · ${params.risers === false ? "sem" : "com"} espelhos` : ""}\n${result.lines.map((l) => `${l.label}: ${l.qty.toLocaleString("pt-BR")} ${l.unit}`).join("\n")}${model.kitchen || model.bathroom || model.counter ? "\nMóveis e acessórios ilustrativos, não inclusos no valor." : ""}`
      : "";
  async function save() {
    if (!model || !params || !client.trim() || !material) {
      toast.error("Preencha o cliente e selecione o material.");
      return false;
    }
    if (unpriced && status !== "rascunho") {
      toast.error("Cadastre os preços do material e dos extras antes de enviar ou aprovar.");
      return false;
    }
    setSaving(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setSaving(false);
      toast.error("Entre novamente para salvar.");
      return false;
    }
    const payload = {
      client_name: client.trim(),
      phone: phone.trim() || null,
      model_id: model.id,
      params: { ...params },
      material_id: material.id,
      area_m2: result.area,
      total: result.total,
      breakdown: result.lines.map((line) => ({ ...line })),
      status,
      notes: notes.trim() || null,
    };
    const saved = id
      ? await supabase.from("quotes").update(payload).eq("id", id).select("*").single()
      : await supabase
          .from("quotes")
          .insert({ ...payload, created_by: auth.user.id })
          .select("*")
          .single();
    setSaving(false);
    if (saved.error || !saved.data) {
      toast.error("Não foi possível salvar o orçamento.");
      return false;
    }
    setId(saved.data.id);
    const published = await supabase.rpc("publish_quote_link", { _quote_id: saved.data.id });
    const token = published.error ? null : published.data;
    setLinkToken(token);
    setSnapshot(result);
    dirty.current = false;
    await load();
    toast.success("Orçamento salvo.");
    if (!token) toast.error("Orçamento salvo, mas não foi possível criar o link. Tente novamente.");
    return { id: saved.data.id, token };
  }
  async function blob() {
    const c = canvas.current;
    if (!c) throw new Error("Aguarde o projeto carregar.");
    if (!stonePhoto.url)
      throw new Error("Adicione uma foto ao material antes de baixar ou enviar o projeto.");
    if (c.closest("[data-photo-ready]")?.getAttribute("data-photo-ready") !== "true")
      throw new Error("Aguarde a foto da pedra carregar.");
    return new Promise<Blob>((resolve, reject) =>
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Não foi possível criar a imagem."))),
        "image/png",
      ),
    );
  }
  async function download() {
    try {
      const b = await blob();
      const url = URL.createObjectURL(b);
      const a = document.createElement("a");
      a.href = url;
      a.download = `projeto-${client.trim() || "marmoraria-forte"}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível baixar.");
    }
  }
  async function share() {
    if (unpriced) {
      toast.error("Cadastre os preços na aba Materiais antes de enviar.");
      return;
    }
    if (!client.trim()) {
      toast.error("Preencha o cliente antes de enviar.");
      return;
    }
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    try {
      const saved = await save();
      if (!saved || !saved.token) { popup?.close(); return; }
      const url = quoteShareUrl(QUOTE_PUBLIC_ORIGIN, saved.token);
      const text = `*MARMORARIA FORTE — ORÇAMENTO*\nCliente: ${client.trim()}\n\n${description}\n\n*Total: ${money(result.total)}*\n\nConfira seu projeto 3D, medidas e valores:\n${url}`;
      const digits = phone.replace(/\D/g, "");
      const dest = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
      const whatsapp = `https://wa.me/${dest}?text=${encodeURIComponent(text)}`;
      if (popup) popup.location.replace(whatsapp);
      else { setLinkDialog(true); toast.info("Copie o link do cliente para enviar no WhatsApp."); }
    } catch (e) {
      popup?.close();
      toast.error("Não foi possível preparar o link. Tente novamente.");
    }
  }
  async function prepareLink() {
    const saved = await save();
    if (saved && saved.token) setLinkDialog(true);
  }
  async function revokeLink() {
    if (!id || !window.confirm("Desativar o link deste orçamento? Quem recebeu não poderá mais abri-lo.")) return;
    const result = await supabase.from("quote_shares").update({ active: false }).eq("quote_id", id);
    if (result.error) { toast.error("Não foi possível desativar o link."); return; }
    setLinkToken(null); setLinkDialog(false); await load(); toast.success("Link desativado.");
  }
  if (view === "list")
    return (
      <section className="quote-workspace space-y-6 py-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold">Orçamentos</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {quotes.length} {quotes.length === 1 ? "projeto salvo" : "projetos salvos"}
            </p>
          </div>
          <Button
            onClick={() => {
              void load();
              setCategory("all");
              setView("gallery");
            }}
          >
            <Plus />
            Novo orçamento
          </Button>
        </div>
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            aria-label="Buscar orçamentos"
            className="pl-9"
            placeholder="Buscar cliente ou modelo"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {loading ? (
          <p className="py-12 text-center text-muted-foreground">Carregando orçamentos...</p>
        ) : quotes.length === 0 ? (
          <div className="flex flex-col items-center gap-4 border-y border-border py-16">
            <Box className="size-10 text-muted-foreground" />
            <h3 className="font-display text-lg font-semibold">Nenhum orçamento salvo</h3>
            <Button variant="outline" onClick={() => setView("gallery")}>
              <Plus />
              Escolher um modelo
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {quotes
              .filter((q) =>
                `${q.client_name} ${QUOTE_MODELS.find((m) => m.id === q.model_id)?.name ?? ""}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((q) => (
                <div
                  key={q.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4 sm:flex"
                >
                  <div className="hidden h-20 w-32 shrink-0 overflow-hidden rounded-md bg-quote-stage sm:block">
                    {(() => {
                      const savedModel = QUOTE_MODELS.find((m) => m.id === q.model_id);
                      return savedModel ? <QuoteModelPreview model={savedModel} /> : null;
                    })()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-semibold">{q.client_name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {QUOTE_MODELS.find((m) => m.id === q.model_id)?.name} ·{" "}
                      {statusNames[q.status as keyof typeof statusNames] ?? q.status}
                    </p>
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-2 sm:col-span-1">
                    <strong className="mr-2 tabular-nums">{money(q.total)}</strong>
                    <Button
                      variant="outline"
                      size="icon"
                      title="Duplicar orçamento"
                      aria-label={`Duplicar orçamento de ${q.client_name}`}
                      onClick={() => duplicateSaved(q)}
                    >
                      <CopyPlus />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="text-destructive"
                      title="Excluir orçamento"
                      aria-label={`Excluir orçamento de ${q.client_name}`}
                      disabled={deleting !== null}
                      onClick={() => void deleteQuote(q.id, q.client_name)}
                    >
                      <Trash2 />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      title="Abrir orçamento"
                      aria-label={`Abrir orçamento de ${q.client_name}`}
                      onClick={() => open(q)}
                    >
                      <Pencil />
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    );
  if (view === "gallery")
    return (
      <QuoteGallery
        category={category}
        onCategory={setCategory}
        onChoose={choose}
        onBack={() => setView("list")}
      />
    );
  if (!model || !params) return null;
  return (
    <section className="quote-workspace space-y-5 py-5">
      <nav
        aria-label="Navegação do projeto"
        className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground"
      >
        <Button variant="ghost" size="sm" onClick={() => leave("list")}>
          Orçamentos
        </Button>
        <ChevronRight className="size-3 shrink-0" />
        <Button variant="ghost" size="sm" onClick={() => leave("gallery")}>
          Projetos prontos
        </Button>
        <ChevronRight className="size-3 shrink-0" />
        <span className="truncate text-foreground">{model.name}</span>
      </nav>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Voltar aos modelos"
            title="Voltar aos modelos"
            onClick={() => leave("gallery")}
          >
            <ArrowLeft />
          </Button>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Orçamento {id ? "salvo" : "novo"}</p>
            <h2 className="break-words font-display text-lg font-bold sm:text-xl">{model.name}</h2>
          </div>
        </div>
        <div className="col-span-2 flex shrink-0 justify-end gap-2 sm:col-span-1">
          {id && <Button
            variant="outline"
            size="icon"
            className="text-destructive"
            title="Excluir orçamento"
            aria-label="Excluir orçamento"
            disabled={saving || deleting !== null}
            onClick={() => void deleteQuote(id, quotes.find((q) => q.id === id)?.client_name ?? client)}
          ><Trash2 /></Button>}
          <Button
            variant="outline"
            size="icon"
            className="sm:w-auto sm:px-4"
            title="Duplicar orçamento"
            aria-label="Duplicar orçamento"
            disabled={saving || deleting !== null}
            onClick={startCopy}
          >
            <CopyPlus />
            <span className="hidden sm:inline">Duplicar</span>
          </Button>
          <Button onClick={() => void save()} disabled={saving || deleting !== null}>
            <Save />
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <div
            className="relative h-[400px] overflow-hidden bg-quote-stage sm:h-[560px]"
            data-quote-viewer
          >
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  Carregando projeto 3D...
                </div>
              }
            >
              <Scene
                model={model}
                params={params}
                photoUrl={stonePhoto.url}
                width={defaultReference ? 60 : (material?.slab_width_cm ?? 300)}
                height={defaultReference ? 60 : (material?.slab_height_cm ?? 200)}
                finish={
                  defaultReference && material?.name.toLowerCase().includes("escovado")
                    ? "escovado"
                    : (material?.surface_finish ?? "polido")
                }
                onCanvas={capture}
              />
            </Suspense>
            {!stonePhoto.url && (
              <p
                role="status"
                className="absolute left-3 top-3 bg-background/90 px-3 py-2 text-xs text-foreground"
              >
                {stonePhoto.error ??
                  (stonePhoto.loading ? "Carregando foto da chapa..." : "Material sem foto")}
              </p>
            )}
            <div
              className="pointer-events-none absolute bottom-3 left-3 bg-background/90 px-3 py-2 text-xs tabular-nums"
              hidden={model.shape === "escada"}
            >
              {params.length} × {params.depth} cm · {params.thickness} cm ·{" "}
              {result.area.toLocaleString("pt-BR")} m²
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium">{material?.name ?? "Escolha o material"}</span>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void download()}>
                <Download />
                Baixar imagem
              </Button>
              <Button variant="outline" size="sm" disabled={saving} onClick={() => void prepareLink()}>
                <Link2 /> Link do cliente
              </Button>
              <Button variant="outline" size="sm" disabled={saving} onClick={() => void share()}>
                <MessageCircle />
                WhatsApp
              </Button>
            </div>
          </div>
        </div>
        <aside className="min-w-0 lg:border-l lg:border-border lg:pl-5">
          <Tabs defaultValue="projeto" className="space-y-5">
            <TabsList aria-label="Editar orçamento" className="grid h-10 w-full grid-cols-3">
              <TabsTrigger value="projeto" className="gap-1.5">
                <Ruler className="size-3.5" />
                Projeto
              </TabsTrigger>
              <TabsTrigger value="cliente" className="gap-1.5">
                <UserRound className="size-3.5" />
                Cliente
              </TabsTrigger>
              <TabsTrigger value="valores" className="gap-1.5">
                <ReceiptText className="size-3.5" />
                Valores
              </TabsTrigger>
            </TabsList>
            <TabsContent
              value="cliente"
              forceMount
              className="space-y-5 data-[state=inactive]:hidden"
            >
              {" "}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="quote-client">Cliente</Label>
                  <Input
                    id="quote-client"
                    value={client}
                    onChange={(e) => {
                      setClient(e.target.value);
                      dirty.current = true;
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quote-phone">WhatsApp do cliente</Label>
                  <Input
                    id="quote-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      dirty.current = true;
                    }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-notes">Observações do orçamento</Label>
                <Textarea
                  id="quote-notes"
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    dirty.current = true;
                  }}
                />
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-44 space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={status}
                    onValueChange={(v) => {
                      setStatus(v);
                      dirty.current = true;
                    }}
                  >
                    <SelectTrigger aria-label="Status do orçamento">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map((s) => (
                        <SelectItem key={s} value={s}>
                          {statusNames[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {status === "aprovado" && (
                  <Button
                    variant="outline"
                    onClick={async () => {
                      if (!(await save())) return;
                      onCreateService({
                        client_name: client,
                        phone,
                        material_id: materialId,
                        description,
                        total_amount: String(result.total),
                        notes: `Orçamento ${id ?? ""}${notes ? `\n${notes}` : ""}`,
                      });
                    }}
                  >
                    <FileCheck />
                    Criar serviço
                  </Button>
                )}
              </div>
            </TabsContent>
            <TabsContent
              value="projeto"
              forceMount
              className="space-y-5 data-[state=inactive]:hidden"
            >
              <div className="space-y-2">
                <Label>Material</Label>
                <Select
                  value={materialId}
                  onValueChange={(v) => {
                    setMaterialId(v);
                    setSnapshot(null);
                    dirty.current = true;
                  }}
                >
                  <SelectTrigger aria-label="Material do orçamento">
                    <SelectValue placeholder="Selecione a pedra" />
                  </SelectTrigger>
                  <SelectContent>
                    {materials.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {money(material?.price_per_m2 ?? 0)} / m²
                </p>
                {stonePhoto.url && (
                  <img
                    src={stonePhoto.url}
                    alt={`Foto de ${material?.name ?? "pedra"}`}
                    className="aspect-[3/1] w-full border border-border object-cover"
                  />
                )}
                <p className="text-xs text-muted-foreground">
                  {material?.slab_photo
                    ? "Foto da chapa"
                    : "Foto de referência · o lote pode variar"}
                </p>
              </div>
              <div>
                <h3 className="mb-3 font-semibold">Medidas</h3>
                {model.counter && <p className="mb-3 text-xs text-muted-foreground">Mureta e equipamentos são ilustrativos; pés, revestimentos e tampos de pedra entram no valor. {model.counter.estimatedMeasures ? "Medidas iniciais sugeridas: a referência está cortada. Confira no local." : "Confira as medidas no local."} {model.counter.passage ? "Vão ilustrativo de 80 cm; confirme a sustentação profissionalmente." : ""}</p>}
                <div className="grid grid-cols-2 gap-3">
                  <Measure
                    name="length"
                    label="Comprimento"
                    value={params.length}
                    min={model.shape === "nicho" ? params.thickness * 2 + 1 : 5}
                    max={600}
                    onChange={(v) => change("length", v)}
                  />
                  <Measure
                    name="depth"
                    label={
                      model.shape === "vertical"
                        ? "Altura da faixa"
                        : model.shape === "escada"
                          ? "Piso do degrau"
                          : "Profundidade"
                    }
                    value={params.depth}
                    min={model.shape === "vertical" ? 1 : params.thickness + 1}
                    max={300}
                    onChange={(v) => change("depth", v)}
                  />
                  <Measure
                    name="thickness"
                    label="Espessura"
                    value={params.thickness}
                    min={1}
                    max={model.shape === "escada" ? Math.min(10, (params.height ?? 17) - 1) : 10}
                    onChange={(v) => change("thickness", v)}
                  />
                  {model.shape === "U" ? (
                    <>
                      <Measure
                        name="return-left"
                        label="Retorno esquerdo"
                        value={params.leftReturnLength ?? params.returnLength}
                        min={params.depth + 10}
                        max={500}
                        onChange={(v) => change("leftReturnLength", v)}
                      />
                      <Measure
                        name="return-right"
                        label="Retorno direito"
                        value={params.rightReturnLength ?? params.returnLength}
                        min={params.depth + 10}
                        max={500}
                        onChange={(v) => change("rightReturnLength", v)}
                      />
                    </>
                  ) : ["L", "acoplada", "degrau", "degrau-duplo"].includes(model.shape) && (
                    <Measure
                      name="return"
                      label={model.shape.startsWith("degrau") ? "Comprimento do nível inferior" : model.shape === "acoplada" ? "Comprimento da mesa acoplada" : "Retorno"}
                      value={params.returnLength}
                      min={model.shape.startsWith("degrau") ? 10 : model.shape === "acoplada" ? 20 : params.depth}
                      max={500}
                      onChange={(v) => change("returnLength", v)}
                    />
                  )}
                  {(model.counter || ["nicho", "mesa", "churrasqueira", "torre", "escada", "piano", "piano-duplo", "cascata", "prateleira", "degrau", "degrau-duplo", "acoplada", "gabinete"].includes(model.shape)) && (
                    <Measure
                      name="height"
                      label={model.shape.startsWith("degrau") || model.shape === "prateleira" ? "Desnível" : model.shape === "escada" ? "Altura do degrau" : "Altura total"}
                      value={params.height ?? 80}
                      min={
                        model.shape === "nicho" ? params.thickness * 2 + 1 : params.thickness + 1
                      }
                      max={model.shape === "escada" ? 30 : 250}
                      onChange={(v) => change("height", v)}
                    />
                  )}
                  {!isAssemblyShape(model.shape) && model.shape !== "redonda" && (
                    <Measure
                      name="backsplash"
                      label={model.counter?.twoLevels ? "Desnível do balcão alto" : "Frontão (0 = sem)"}
                      value={params.backsplash}
                      min={0}
                      max={80}
                      onChange={(v) => change("backsplash", v)}
                    />
                  )}
                  {!isAssemblyShape(model.shape) && (
                    <Measure
                      name="skirt"
                      label="Saia frontal (0 = sem)"
                      value={params.skirt}
                      min={0}
                      max={80}
                      onChange={(v) => change("skirt", v)}
                    />
                  )}
                  {sideSkirtSegments(model.shape, params).length > 0 && (
                    <Measure
                      name="sideSkirt"
                      label="Saia nas laterais (0 = sem)"
                      value={params.sideSkirt}
                      min={0}
                      max={80}
                      onChange={(v) => change("sideSkirt", v)}
                    />
                  )}
                </div>
                {model.shape === "escada" && (
                  <div className="mt-3 space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="quote-steps">Quantidade de degraus</Label>
                      <Input
                        id="quote-steps"
                        type="number"
                        min={1}
                        max={20}
                        value={params.steps ?? 4}
                        onChange={(e) =>
                          change(
                            "steps",
                            Math.max(1, Math.min(20, Math.floor(Number(e.target.value) || 1))),
                          )
                        }
                      />
                    </div>
                    <Label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={params.risers !== false}
                        onChange={(e) => change("risers", e.target.checked)}
                      />
                      Incluir espelhos
                    </Label>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      Altura total:{" "}
                      {((params.steps ?? 4) * (params.height ?? 17)).toLocaleString("pt-BR")} cm ·
                      Avanço total: {((params.steps ?? 4) * params.depth).toLocaleString("pt-BR")}{" "}
                      cm
                    </p>
                  </div>
                )}
                {model.shape === "nicho" && (
                  <Label className="mt-3 flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={params.shelf ?? false}
                      onChange={(e) => change("shelf", e.target.checked)}
                    />
                    Prateleira central
                  </Label>
                )}
              </div>
              <div className="space-y-3">
                <h3 className="font-semibold">
                  {canHaveSink(model) ? "Cuba e acabamentos" : "Acabamentos"}
                </h3>
                {canHaveSink(model) && (
                  <>
                    <Select
                      value={params.sink}
                      onValueChange={(v) => change("sink", v as QuoteParams["sink"])}
                    >
                      <SelectTrigger aria-label="Tipo de cuba">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sem cuba</SelectItem>
                        <SelectItem value="sobrepor">Cuba de sobrepor</SelectItem>
                        <SelectItem value="embutir">Cuba de embutir</SelectItem>
                        <SelectItem value="semi-encaixe">Cuba semi-encaixe</SelectItem>
                        <SelectItem value="corrida">Cuba corrida esculpida</SelectItem>
                        <SelectItem value="esculpida">Cuba esculpida</SelectItem>
                        <SelectItem value="apoio">Cuba de apoio</SelectItem>
                      </SelectContent>
                    </Select>
                    {model.bathroom && <>
                      {params.sink !== "none" && params.sink !== "corrida" && <div className="space-y-2">
                        <Label htmlFor="quote-sink-count">Quantidade de cubas</Label>
                        <Input id="quote-sink-count" type="number" min={1} max={6} value={params.sinkCount ?? 1}
                          onChange={(e) => change("sinkCount", Math.max(1, Math.min(6, Math.floor(Number(e.target.value) || 1))))} />
                      </div>}
                      {params.sink === "apoio" && <Select value={params.sinkShape ?? "redonda"} onValueChange={(value) => change("sinkShape", value as QuoteParams["sinkShape"])}>
                        <SelectTrigger aria-label="Formato da cuba"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="redonda">Redonda</SelectItem><SelectItem value="oval">Oval</SelectItem><SelectItem value="retangular">Retangular</SelectItem><SelectItem value="organica">Orgânica</SelectItem></SelectContent>
                      </Select>}
                      <p className="text-xs text-muted-foreground">Móveis, espelhos, torneiras e acessórios são ilustrativos. Acessibilidade exige conferência profissional no local.</p>
                    </>}
                    <div className="space-y-2">
                      <Label htmlFor="quote-holes">Furos de torneira</Label>
                      <Input
                        id="quote-holes"
                        type="number"
                        min={0}
                        max={model.bathroom ? 6 : 3}
                        value={params.faucetHoles}
                        onChange={(e) =>
                          change(
                            "faucetHoles",
                            Math.max(0, Math.min(model.bathroom ? 6 : 3, Math.floor(Number(e.target.value) || 0))),
                          )
                        }
                      />
                    </div>
                  </>
                )}
                <Label className="flex items-center gap-2">
                  <input
                    className="size-4 accent-primary"
                    type="checkbox"
                    checked={params.miter45}
                    onChange={(e) => change("miter45", e.target.checked)}
                  />
                  Acabamento 45°
                </Label>
              </div>
            </TabsContent>
            <TabsContent
              value="valores"
              forceMount
              className="space-y-3 data-[state=inactive]:hidden"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Composição do valor</h3>
                {snapshot && (
                  <Button
                    size="icon"
                    variant="ghost"
                    title="Recalcular com os preços atuais"
                    aria-label="Recalcular com os preços atuais"
                    onClick={() => {
                      setSnapshot(null);
                      dirty.current = true;
                    }}
                  >
                    <RefreshCw className="size-4" />
                  </Button>
                )}
              </div>
              {result.lines.map((l, i) => (
                <div key={i} className="flex justify-between gap-3 text-sm">
                  <div>
                    <p>{l.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {l.qty.toLocaleString("pt-BR")} {l.unit} × {money(l.unitPrice)}
                    </p>
                  </div>
                  <span className="shrink-0 tabular-nums">{money(l.total)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-3 text-xl font-bold">
                <span>Total</span>
                <span className="tabular-nums">{money(result.total)}</span>
              </div>
              {unpriced && (
                <p className="text-sm text-destructive">
                  Preço pendente. Cadastre os valores na aba Materiais.
                </p>
              )}
              {params.sink === "apoio" && (
                <p className="text-xs text-muted-foreground">
                  Cuba de apoio ilustrativa, não inclusa no valor.
                </p>
              )}
              {model.category === "churrasqueira" && (
                <p className="text-xs text-muted-foreground">
                  Somente as peças em pedra. Equipamento, alvenaria e instalação não inclusos.
                </p>
              )}
              {model.kitchen && <p className="text-xs text-muted-foreground">Armários, alvenaria e equipamentos são ilustrativos e não estão inclusos no valor. O gabinete de pedra e o pé de piano, quando presentes, entram na composição da pedra.</p>}
            </TabsContent>
          </Tabs>
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-border pt-5">
            <div>
              <p className="text-xs text-muted-foreground">Total do orçamento</p>
              <strong className="text-xl tabular-nums">{money(result.total)}</strong>
            </div>
            <Button
              variant="secondary"
              size="icon"
              title="Enviar no WhatsApp"
              aria-label="Enviar no WhatsApp"
              onClick={() => void share()}
              disabled={saving}
            >
              <MessageCircle />
            </Button>
          </div>
        </aside>
      </div>
      <Dialog open={linkDialog} onOpenChange={setLinkDialog}>
        <DialogContent><DialogHeader><DialogTitle>Link do orçamento</DialogTitle><DialogDescription>Projeto 3D, resumo e valores. Quem receber este link poderá visualizar e aprovar este orçamento.</DialogDescription></DialogHeader>
          {linkToken && <><Input readOnly aria-label="Link do cliente" value={quoteShareUrl(QUOTE_PUBLIC_ORIGIN, linkToken)} />
          <div className="flex flex-wrap gap-2"><Button onClick={() => { void navigator.clipboard.writeText(quoteShareUrl(QUOTE_PUBLIC_ORIGIN, linkToken)).then(() => toast.success("Link copiado."), () => toast.error("Selecione e copie o link acima.")); }}><Copy />Copiar link</Button>
          <Button variant="outline" asChild><a href={quoteShareUrl(QUOTE_PUBLIC_ORIGIN, linkToken)} target="_blank" rel="noopener noreferrer"><ExternalLink />Abrir</a></Button>
          <Button variant="outline" disabled={saving} onClick={() => void share()}><MessageCircle />WhatsApp</Button>
          <Button variant="ghost" onClick={() => void revokeLink()}><ShieldOff />Desativar link</Button></div></>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
