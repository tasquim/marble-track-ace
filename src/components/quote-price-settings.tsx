import { useEffect, useRef, useState } from "react";
import { Check, Pencil, X, Upload, ImageOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Material } from "@/lib/production";
import type { Database } from "@/integrations/supabase/types";
import { STONE_PHOTOS, SURFACE_FINISHES, stoneReference, photoValidation } from "@/lib/stone-library";
import { useStonePhoto } from "@/hooks/use-stone-photo";
const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function QuotePriceSettings({
  materials,
  onSaved,
}: {
  materials: Material[];
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Material | null>(null),
    [price, setPrice] = useState("0"),
    [reference, setReference] = useState("none"),
    [finish, setFinish] = useState("polido"),
    [width, setWidth] = useState("300"),
    [height, setHeight] = useState("200"),
    [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const currentPhoto = useStonePhoto(photoPath, editing?.name ?? "", reference);
  useEffect(() => {
    if (!photo) { setPreview(null); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const [extras, setExtras] = useState<Database["public"]["Tables"]["quote_extras"]["Row"][]>([]);
  const [extraDrafts, setExtraDrafts] = useState<Record<string, string>>({});
  async function load() {
    const { data, error } = await supabase.from("quote_extras").select("*").order("name");
    if (error) toast.error("Não foi possível carregar os preços de extras.");
    else setExtras(data ?? []);
  }
  useEffect(() => {
    void load();
  }, []);
  async function saveMaterial() {
    if (!editing) return;
    setSaving(true);
    let path = photoPath;
    if (photo) {
      const ext = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
      path = `${editing.id}/${crypto.randomUUID()}.${ext}`;
      const uploaded = await supabase.storage.from("material-slabs").upload(path, photo, { contentType: photo.type });
      if (uploaded.error) {
        setSaving(false);
        toast.error("Não foi possível enviar a foto. Suas alterações foram mantidas.");
        return;
      }
    }
    const { error } = await supabase
      .from("materials")
      .update({ price_per_m2: Number(price), slab_photo: path, stone_reference: reference,
        surface_finish: finish, slab_width_cm: Number(width), slab_height_cm: Number(height) })
      .eq("id", editing.id);
    setSaving(false);
    if (error) {
      if (photo && path) await supabase.storage.from("material-slabs").remove([path]);
      toast.error("Não foi possível salvar. Suas alterações foram mantidas.");
      return;
    }
    if (editing.slab_photo && editing.slab_photo !== path)
      await supabase.storage.from("material-slabs").remove([editing.slab_photo]);
    setEditing(null);
    setPhoto(null);
    await onSaved();
    toast.success("Preço e aparência atualizados.");
  }
  async function saveExtra(id: string) {
    const value = Number(extraDrafts[id]);
    if (!Number.isFinite(value) || value < 0) return;
    const { error } = await supabase.from("quote_extras").update({ price: value }).eq("id", id);
    if (error) {
      toast.error("Não foi possível salvar o extra.");
      return;
    }
    await load();
    window.dispatchEvent(new Event("quote-prices-updated"));
    setExtraDrafts((d) => {
      const next = { ...d };
      delete next[id];
      return next;
    });
    toast.success("Preço do extra atualizado.");
  }
  return (
    <section className="space-y-6 border-t border-border py-6">
      <h2 className="font-display text-xl font-bold">Preços dos orçamentos</h2>
      {editing && (
        <div className="space-y-3 border-b border-border pb-4">
          <h3 className="font-semibold">{editing.name}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="stone-price">Preço / m² (R$)</Label>
              <Input
                id="stone-price"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Acabamento da superfície</Label>
              <Select value={finish} onValueChange={setFinish}>
                <SelectTrigger aria-label="Acabamento da superfície">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SURFACE_FINISHES.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
            <div className="flex aspect-square items-center justify-center overflow-hidden border border-border bg-muted">
              {preview || currentPhoto.url ? <img src={preview ?? currentPhoto.url ?? ""} alt={`Foto de ${editing.name}`} className="h-full w-full object-contain" /> : <ImageOff className="size-8 text-muted-foreground" />}
            </div>
            <div className="min-w-0 space-y-3">
              <Label>Foto da chapa</Label>
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Enviar foto da chapa" onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const error = photoValidation(file);
                if (error) { toast.error(error); return; }
                setPhoto(file); setWidth("300"); setHeight("200");
              }} />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => fileInput.current?.click()} disabled={saving}><Upload />{photo || photoPath ? "Trocar foto" : "Enviar foto"}</Button>
                {(photo || photoPath || reference !== "none") && <Button variant="ghost" size="icon" title="Remover foto" aria-label="Remover foto" disabled={saving} onClick={() => { setPhoto(null); setPhotoPath(null); setReference("none"); }}><X /></Button>}
              </div>
              <p className="text-xs text-muted-foreground">JPG, PNG ou WebP · até 10 MB{photo ? ` · ${photo.name}` : ""}</p>
              {currentPhoto.error && <p role="alert" className="text-xs text-destructive">{currentPhoto.error}</p>}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label htmlFor="slab-width">Largura fotografada (cm)</Label><Input id="slab-width" type="number" min="1" max="1000" value={width} onChange={(e) => setWidth(e.target.value)} /></div>
                <div className="space-y-1"><Label htmlFor="slab-height">Altura fotografada (cm)</Label><Input id="slab-height" type="number" min="1" max="1000" value={height} onChange={(e) => setHeight(e.target.value)} /></div>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Fotos de referência</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STONE_PHOTOS.map((p) => <Button key={p.id} variant="outline" aria-pressed={reference === p.id && !photo && !photoPath} className={`h-auto flex-col items-stretch overflow-hidden p-0 whitespace-normal text-left ${reference === p.id && !photo && !photoPath ? "ring-2 ring-ring" : ""}`} onClick={() => { setReference(p.id); setPhoto(null); setPhotoPath(null); setWidth("60"); setHeight("60"); }}>
                <img src={p.url} alt={p.name} className="aspect-[2/1] w-full object-cover" /><span className="px-2 py-2 text-xs">{p.name}</span>
              </Button>)}
            </div>
            <p className="text-xs text-muted-foreground">Fotos de catálogo · variações naturais entre lotes · escala ajustável</p>
            {stoneReference("", reference) && <a className="text-xs text-muted-foreground underline" href={stoneReference("", reference)?.source} target="_blank" rel="noreferrer">Fonte: Casoca — referência fotográfica</a>}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={saveMaterial}
              disabled={saving || !Number.isFinite(Number(price)) || Number(price) < 0 || ![width, height].every((v) => Number.isFinite(Number(v)) && Number(v) >= 1 && Number(v) <= 1000)}
            >
              <Check />
              {saving ? "Salvando..." : "Salvar material"}
            </Button>
            <Button variant="ghost" disabled={saving} onClick={() => { setEditing(null); setPhoto(null); }}>
              <X />
              Cancelar
            </Button>
          </div>
        </div>
      )}
      <div className="divide-y divide-border">
        {materials.map((m) => (
          <div className="flex items-center justify-between gap-3 py-3" key={m.id}>
            <div>
              <p className="font-medium">{m.name}</p>
              <p className="text-sm text-muted-foreground">
                {money(m.price_per_m2)} / m² · {m.slab_photo ? "Foto da chapa" : stoneReference(m.name, m.stone_reference) ? "Foto de referência" : "Sem foto"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Editar preço de ${m.name}`}
              title="Editar preço e aparência"
              onClick={() => {
                setEditing(m);
                setPrice(String(m.price_per_m2));
                const ref = stoneReference(m.name, m.stone_reference);
                setReference(m.stone_reference ?? ref?.id ?? "none");
                setPhoto(null);
                setPhotoPath(m.slab_photo);
                setWidth(String(!m.slab_photo && !m.stone_reference && ref ? 60 : m.slab_width_cm));
                setHeight(String(!m.slab_photo && !m.stone_reference && ref ? 60 : m.slab_height_cm));
                setFinish(!m.stone_reference && m.name.toLowerCase().includes("escovado") ? "escovado" : m.surface_finish);
              }}
            >
              <Pencil />
            </Button>
          </div>
        ))}
      </div>
      <h3 className="font-display text-lg font-semibold">Extras e acabamentos</h3>
      <div className="divide-y divide-border">
        {extras.map((e) => (
          <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{e.name}</p>
              <p className="text-sm text-muted-foreground">
                {e.unit === "ml" ? "Por metro linear" : "Por unidade"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                aria-label={`Preço de ${e.name}`}
                className="w-28"
                type="number"
                min="0"
                step="0.01"
                value={extraDrafts[e.id] ?? String(e.price)}
                onChange={(v) => setExtraDrafts((d) => ({ ...d, [e.id]: v.target.value }))}
              />
              <Button
                size="icon"
                title="Salvar preço"
                aria-label={`Salvar preço de ${e.name}`}
                disabled={extraDrafts[e.id] === undefined}
                onClick={() => void saveExtra(e.id)}
              >
                <Check />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
