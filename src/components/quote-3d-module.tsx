import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ArrowLeft, Box, Rotate3D, Search } from "lucide-react";
import { QuoteProjectLibrary } from "@/components/quote-project-library";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { QUOTE_CATEGORIES, QUOTE_MODELS, priceQuote, type QuoteModel, type QuoteParams } from "@/lib/quote-pricing";
import { Button } from "@/components/ui/button";

type MaterialChoice = { id: string; name: string; price_per_m2?: number; color?: string; texture?: string };
type Extra = { code: string; name: string; unit: string; price: number };

function StonePiece({ position, size, color }: { position: [number, number, number]; size: [number, number, number]; color: string }) {
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={0.38}/></mesh>;
}

function CounterModel({ model, params, color }: { model: QuoteModel; params: QuoteParams; color: string }) {
  const isL = model.shape === "L";
  const isU = model.shape === "U";
  const width = params.length / 100;
  const depth = params.depth / 100;
  const returnDepth = params.returnLength / 100;
  const thickness = Math.max(params.thickness / 100, 0.018);
  const skirtHeight = params.skirt / 100;
  const backsplashHeight = params.backsplash / 100;
  const extension = Math.max(0, returnDepth - depth);
  const sideOffset = width / 2 - depth / 2;
  const sinkSize: [number, number] = [Math.min(width * 0.35, 0.48), Math.min(depth * 0.52, 0.36)];

  return <group>
    <StonePiece position={[0, 0, 0]} size={[width, thickness, depth]} color={color}/>
    {(isL || isU) && returnDepth > depth && <StonePiece position={[-sideOffset, 0, -extension / 2]} size={[depth, thickness, returnDepth]} color={color}/>}
    {isU && returnDepth > depth && <StonePiece position={[sideOffset, 0, -extension / 2]} size={[depth, thickness, returnDepth]} color={color}/>}
    {backsplashHeight > 0 && <StonePiece position={[0, thickness / 2 + backsplashHeight / 2, -depth / 2 + 0.015]} size={[width, backsplashHeight, 0.03]} color={color}/>}
    {skirtHeight > 0 && <StonePiece position={[0, -thickness / 2 - skirtHeight / 2, depth / 2 - 0.02]} size={[width, skirtHeight, 0.04]} color={color}/>}
    {params.sink !== "none" && <group position={[0, thickness / 2 + 0.012, 0]}>
      <mesh position={[0, -0.035, 0]}><boxGeometry args={[sinkSize[0], 0.07, sinkSize[1]]} /><meshStandardMaterial color="#374151" roughness={0.28}/></mesh>
      <mesh position={[0, 0.01, 0]}><boxGeometry args={[sinkSize[0] + 0.04, 0.02, sinkSize[1] + 0.04]}/><meshStandardMaterial color="#c5cbd1" metalness={0.65} roughness={0.25}/></mesh>
    </group>}
  </group>;
}

export function Quote3DModule({ materials }: { materials: MaterialChoice[] }) {
  const [category, setCategory] = useState<string>(QUOTE_CATEGORIES[0].id);
  const [model, setModel] = useState<QuoteModel>(QUOTE_MODELS[0]);
  const [params, setParams] = useState<QuoteParams>(model.defaults);
  const [materialId, setMaterialId] = useState(materials[0]?.id ?? "");
  const [extras, setExtras] = useState<Extra[]>([]);
  const [search, setSearch] = useState("");
  const [client, setClient] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingProject, setEditingProject] = useState(false);

  useEffect(() => {
    void supabase.from("quote_extras").select("code,name,unit,price").then(({ data, error }) => {
      if (error) toast.error("Não foi possível carregar os extras de orçamento.");
      else setExtras((data ?? []) as Extra[]);
    });
  }, []);

  useEffect(() => {
    if (!materialId && materials[0]) setMaterialId(materials[0].id);
  }, [materialId, materials]);

  const selectedMaterial = materials.find((material) => material.id === materialId);
  const pricing = priceQuote(model, params, Number(selectedMaterial?.price_per_m2 ?? 0), extras);
  const filteredModels = QUOTE_MODELS.filter((item) => item.category === category && item.name.toLowerCase().includes(search.toLowerCase()));

  function updateParam(key: keyof QuoteParams, value: number | boolean | QuoteParams["sink"]) {
    setParams((current) => ({ ...current, [key]: value }));
  }

  async function saveDraft() {
    if (!client.trim() || !materialId) { toast.error("Informe o cliente e selecione uma pedra."); return; }
    setSaving(true);
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        toast.error("Sua sessão expirou. Faça login novamente.");
        return;
      }
      const { error } = await supabase.from("quotes").insert({
        client_name: client.trim(), phone: phone.trim() || null, model_id: model.id,
        params, material_id: materialId, area_m2: pricing.area, total: pricing.total,
        breakdown: pricing.lines, status: "rascunho", created_by: userData.user.id,
      });
      if (error) {
        console.error("Erro ao salvar orçamento 3D:", error);
        toast.error("Não foi possível salvar o orçamento. Verifique a migração e as permissões do banco.");
      } else {
        toast.success("Orçamento salvo como rascunho.");
      }
    } catch (error) {
      console.error("Erro inesperado ao salvar orçamento 3D:", error);
      toast.error("Ocorreu um erro inesperado ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (!editingProject) return <QuoteProjectLibrary onSelect={(selected) => { setModel(selected); setParams(selected.defaults); setCategory(selected.category); setEditingProject(true); }} />;\n\n  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><Button type="button" variant="outline" size="sm" className="mb-3" onClick={() => setEditingProject(false)}><ArrowLeft className="mr-2 size-4" /> Biblioteca de projetos</Button><h2 className="text-2xl font-bold">Configurar projeto</h2><p className="text-sm text-muted-foreground">{model.name} · ajuste medidas, material e componentes.</p></div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><Rotate3D className="size-4"/> Arraste para girar · scroll para zoom</div>
    </div>
    <div className="flex flex-wrap gap-2">{QUOTE_CATEGORIES.map((item) => <Button key={item.id} variant={category === item.id ? "default" : "outline"} onClick={() => {
      setCategory(item.id); const first = QUOTE_MODELS.find((entry) => entry.category === item.id);
      if (first) { setModel(first); setParams(first.defaults); }
    }}>{item.name}</Button>)}</div>
    <div className="grid gap-4 xl:grid-cols-[minmax(260px,320px)_minmax(0,1fr)_minmax(260px,320px]">
      <section className="space-y-3 rounded-xl border p-3">
        <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input className="pl-9" placeholder="Buscar modelo..." value={search} onChange={(event) => setSearch(event.target.value)}/></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">{filteredModels.map((item) => <button key={item.id} onClick={() => { setModel(item); setParams(item.defaults); }} className={`rounded-lg border p-3 text-left transition ${model.id === item.id ? "border-primary bg-primary/5" : "hover:bg-muted"}`}>
          <div className="flex items-center gap-2"><Box className="size-4"/><span className="font-medium">{item.name}</span></div><span className="text-xs text-muted-foreground">{item.defaults.length} × {item.defaults.depth} cm</span>
        </button>)}</div>
      </section>
      <section className="overflow-hidden rounded-xl border bg-muted/20">
        <div className="h-[360px] min-h-[300px]"><Canvas gl={{ alpha: true, preserveDrawingBuffer: true }} camera={{ position: [2.8, 2.3, 3.5], fov: 40 }}><ambientLight intensity={0.8}/><directionalLight position={[4, 6, 4]} intensity={1.4}/><CounterModel model={model} params={params} color={selectedMaterial?.color ?? "#777777"}/><OrbitControls makeDefault/></Canvas></div>
        <div className="border-t p-3"><div className="font-semibold">{model.name}</div><div className="text-xs text-muted-foreground">Visualização geométrica de protótipo · medidas em centímetros</div></div>
      </section>
      <section className="space-y-4 rounded-xl border p-4">
        <h3 className="font-semibold">Personalizar</h3>
        <div className="grid grid-cols-2 gap-3">
          {(["length", "depth", "thickness"] as const).map((key) => <div key={key} className="space-y-1"><Label>{key === "length" ? "Comprimento (cm)" : key === "depth" ? "Profundidade (cm)" : "Espessura (cm)"}</Label><Input type="number" min="1" value={params[key]} onChange={(event) => updateParam(key, Math.max(1, Number(event.target.value) || 1))}/></div>)}
          {(model.shape === "L" || model.shape === "U") && <div className="space-y-1"><Label>{model.shape === "U" ? "Retornos (cm)" : "Retorno (cm)"}</Label><Input type="number" min="1" value={params.returnLength} onChange={(event) => updateParam("returnLength", Math.max(1, Number(event.target.value) || 1))}/></div>}
          <div className="space-y-1"><Label>Frontão (cm)</Label><Input type="number" min="0" value={params.backsplash} onChange={(event) => updateParam("backsplash", Math.max(0, Number(event.target.value) || 0))}/></div>
          <div className="space-y-1"><Label>Saia (cm)</Label><Input type="number" min="0" value={params.skirt} onChange={(event) => updateParam("skirt", Math.max(0, Number(event.target.value) || 0))}/></div>
          <div className="space-y-1"><Label>Cuba</Label><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={params.sink} onChange={(event) => updateParam("sink", event.target.value as QuoteParams["sink"])}><option value="none">Sem cuba</option><option value="sobrepor">Cuba / recorte</option><option value="esculpida">Cuba esculpida</option><option value="apoio">Cuba de apoio</option></select></div>
          <div className="space-y-1"><Label>Furos para torneira</Label><Input type="number" min="0" value={params.faucetHoles} onChange={(event) => updateParam("faucetHoles", Math.max(0, Number(event.target.value) || 0))}/></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={params.miter45} onChange={(event) => updateParam("miter45", event.target.checked)}/> Acabamento 45°</label>
          <div className="col-span-2 space-y-1"><Label>Material</Label><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={materialId} onChange={(event) => setMaterialId(event.target.value)} disabled={!materials.length}><option value="" disabled>{materials.length ? "Selecione uma pedra" : "Nenhum material cadastrado"}</option>{materials.map((material) => <option key={material.id} value={material.id}>{material.name} — R$ {Number(material.price_per_m2 ?? 0).toFixed(2)}/m²</option>)}</select>{!materials.length && <p className="text-xs text-destructive">Cadastre materiais na aba Materiais para gerar orçamentos.</p>}</div>
        </div>
        <div className="rounded-lg bg-muted p-3"><div className="flex justify-between text-sm"><span>Área estimada</span><strong>{pricing.area.toFixed(2)} m²</strong></div>{pricing.lines.map((line, index) => <div key={index} className="flex justify-between gap-2 py-1 text-sm"><span>{line.label}</span><span>R$ {line.total.toFixed(2)}</span></div>)}<div className="mt-2 flex justify-between border-t pt-2 text-lg font-bold"><span>Total</span><span>R$ {pricing.total.toFixed(2)}</span></div></div>
        <div className="space-y-2"><Label>Cliente</Label><Input value={client} onChange={(event) => setClient(event.target.value)} placeholder="Nome do cliente"/><Label>Telefone (opcional)</Label><Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="WhatsApp"/></div>
        <Button className="w-full" onClick={() => void saveDraft()} disabled={saving || !materials.length || !materialId || !client.trim()}>{saving ? "Salvando..." : "Salvar orçamento (rascunho)"}</Button>
      </section>
    </div>
  </div>;
}
