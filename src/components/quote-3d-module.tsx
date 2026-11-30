import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment } from "@react-three/drei";
import { Box, Ruler, Rotate3D, Search } from "lucide-react";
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
  const L = model.shape === "L";
  const w = params.length / 100, d = params.depth / 100, ret = params.returnLength / 100;
  const thick = Math.max(params.thickness / 100, 0.018);
  const front = params.skirt / 100;
  const back = params.backsplash / 100;
  return <group>
    <StonePiece position={[0,0,0]} size={[w,thick,d]} color={color}/>
    {L && ret>0 && <StonePiece position={[-w/2+d/2,0,-ret/2+d/2]} size={[d,thick,ret]} color={color}/>}
    {back>0 && <StonePiece position={[0,thick/2+back/2,-d/2+0.015]} size={[w,back,0.03]} color={color}/>}
    {front>0 && <StonePiece position={[0,-thick/2-front/2,d/2-0.02]} size={[w,front,0.04]} color={color}/>}
    {params.sink!=="none" && <group position={[0,thick/2+0.012,0]}>
      <mesh position={[0,-0.035,0]}><boxGeometry args={[Math.min(w*.35,.48),.07,Math.min(d*.52,.36)]}/><meshStandardMaterial color="#374151" roughness={.28}/></mesh>
      <mesh position={[0,.01,0]}><boxGeometry args={[Math.min(w*.37,.52),.02,Math.min(d*.54,.4)]}/><meshStandardMaterial color="#c5cbd1" metalness={.65} roughness={.25}/></mesh>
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
  useMemo(() => { void supabase.from("quote_extras").select("code,name,unit,price").then(({data})=>setExtras((data ?? []) as Extra[])); }, []);
  const selectedMaterial = materials.find(m=>m.id===materialId);
  const pricing = priceQuote(model, params, Number(selectedMaterial?.price_per_m2 ?? 0), extras);
  const filtered = QUOTE_MODELS.filter(m=>m.category===category && m.name.toLowerCase().includes(search.toLowerCase()));
  const update = (key: keyof QuoteParams, value: number | boolean | QuoteParams["sink"]) => setParams(p=>({...p,[key]:value}));
  async function saveDraft() {
    if(!client.trim() || !materialId) { toast.error("Informe o cliente e a pedra."); return; }
    setSaving(true);
    const {data:userData}=await supabase.auth.getUser();
    const {error}=await supabase.from("quotes").insert({client_name:client.trim(),phone:phone.trim()||null,model_id:model.id,params,material_id:materialId,area_m2:pricing.area,total:pricing.total,breakdown:pricing.lines,status:"rascunho",created_by:userData.user?.id});
    setSaving(false);
    if(error) toast.error("Não foi possível salvar. Confirme se a migração de orçamentos 3D foi aplicada no banco.");
    else toast.success("Orçamento salvo como rascunho.");
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-bold">Orçamento 3D</h2><p className="text-sm text-muted-foreground">Escolha um modelo, ajuste medidas e material e acompanhe o valor.</p></div><div className="flex items-center gap-2 text-sm text-muted-foreground"><Rotate3D className="size-4"/> Arraste para girar · scroll para zoom</div></div>
    <div className="flex flex-wrap gap-2">{QUOTE_CATEGORIES.map(c=><Button key={c.id} variant={category===c.id?"default":"outline"} onClick={()=>{setCategory(c.id);const first=QUOTE_MODELS.find(m=>m.category===c.id);if(first){setModel(first);setParams(first.defaults)}}}>{c.name}</Button>)}</div>
    <div className="grid gap-4 xl:grid-cols-[minmax(260px,320px)_minmax(0,1fr)_minmax(260px,320px)]">
      <section className="space-y-3 rounded-xl border p-3">
        <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input className="pl-9" placeholder="Buscar modelo..." value={search} onChange={e=>setSearch(e.target.value}/></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">{filtered.map(m=><button key={m.id} onClick={()=>{setModel(m);setParams(m.defaults)}} className={`rounded-lg border p-3 text-left transition ${model.id===m.id?"border-primary bg-primary/5":"hover:bg-muted"}`}><div className="flex items-center gap-2"><Box className="size-4"/><span className="font-medium">{m.name}</span></div><span className="text-xs text-muted-foreground">{m.defaults.length} × {m.defaults.depth} cm</span></button>)}</div>
      </section>
      <section className="overflow-hidden rounded-xl border bg-muted/20">
        <div className="h-[360px] min-h-[300px]"><Canvas camera={{position:[2.8,2.3,3.5],fov:40}} shadows><ambientLight intensity={.7}/><directionalLight position={[4,6,4]} intensity={1.3} castShadow/><Environment preset="city"/><CounterModel model={model} params={params} color={selectedMaterial?.color ?? "#777777"}/><ContactShadows position={[0,-.55,0]} opacity={.35} scale={6}/><OrbitControls makeDefault/></Canvas></div>
        <div className="border-t p-3"><div className="font-semibold">{model.name}</div><div className="text-xs text-muted-foreground">Visualização 3D básica parametrizada · medidas em centímetros</div></div>
      </section>
      <section className="space-y-4 rounded-xl border p-4">
        <h3 className="font-semibold">Personalizar</h3>
        <div className="grid grid-cols-2 gap-3">{(["length","depth","thickness"] as const).map(k=><div key={k} className="space-y-1"><Label>{k==="length"?"Comprimento (cm)":k==="depth"?"Profundidade (cm)":"Espessura (cm)"}</Label><Input type="number" min="1" value={params[k]} onChange={e=>update(k,Math.max(1,Number(e.target.value)||1)}/></div>)}
        {model.shape==="L"&&<div className="space-y-1"><Label>Retorno (cm)</Label><Input type="number" min="1" value={params.returnLength} onChange={e=>update("returnLength",Math.max(1,Number(e.target.value)||1)}/></div>}
        <div className="space-y-1"><Label>Frontão (cm)</Label><Input type="number" min="0" value={params.backsplash} onChange={e=>update("backsplash",Math.max(0,Number(e.target.value)||0)}/></div>
        <div className="space-y-1"><Label>Saia (cm)</Label><Input type="number" min="0" value={params.skirt} onChange={e=>update("skirt",Math.max(0,Number(e.target.value)||0)}/></div>
        <div className="space-y-1"><Label>Cuba</Label><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={params.sink} onChange={e=>update("sink",e.target.value as QuoteParams["sink"])}><option value="none">Sem cuba</option><option value="sobrepor">Cuba / recorte</option><option value="esculpida">Cuba esculpida</option><option value="apoio">Cuba de apoio</option></select></div>
        <div className="space-y-1"><Label>Furos para torneira</Label><Input type="number" min="0" value={params.faucetHoles} onChange={e=>update("faucetHoles",Math.max(0,Number(e.target.value)||0)}/></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={params.miter45} onChange={e=>update("miter45",e.target.checked)}/> Acabamento 45°</label>
        <div className="col-span-2 space-y-1"><Label>Material</Label><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={materialId} onChange={e=>setMaterialId(e.target.value)}>{materials.map(m=><option key={m.id} value={m.id}>{m.name} — R$ {Number(m.price_per_m2??0).toFixed(2)}/m²</option>)}</select></div>
        </div>
        <div className="rounded-lg bg-muted p-3"><div className="flex justify-between text-sm"><span>Área estimada</span><strong>{pricing.area.toFixed(2)} m²</strong></div>{pricing.lines.map((line,i)=><div key={i} className="flex justify-between gap-2 py-1 text-sm"><span>{line.label}</span><span>R$ {line.total.toFixed(2)}</span></div>)}<div className="mt-2 flex justify-between border-t pt-2 text-lg font-bold"><span>Total</span><span>R$ {pricing.total.toFixed(2)}</span></div></div>
        <div className="space-y-2"><Label>Cliente</Label><Input value={client} onChange={e=>setClient(e.target.value)} placeholder="Nome do cliente"/><Label>Telefone (opcional)</Label><Input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="WhatsApp"/></div>
        <Button className="w-full" onClick={()=>void saveDraft()} disabled={saving}>{saving?"Salvando...":"Salvar orçamento (rascunho)"}</Button>
      </section>
    </div>
  </div>;
}
