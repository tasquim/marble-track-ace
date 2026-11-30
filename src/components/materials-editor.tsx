import { useState, type FormEvent } from "react";
import { Pencil, Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Material } from "@/lib/production";
import { normalizeStoneTexture, STONE_TEXTURE_OPTIONS, stoneTextureLabel, type StoneTextureKind } from "@/lib/stone-texture";

const DEFAULT_STONE_COLOR = "#8a8580";

export function MaterialsEditor({ materials, onSaved, inline = false }: { materials: Material[]; onSaved: () => Promise<void>; inline?: boolean }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [pricePerM2, setPricePerM2] = useState("0");
  const [color, setColor] = useState(DEFAULT_STONE_COLOR);
  const [texture, setTexture] = useState<StoneTextureKind>("granito");
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setId(null);
    setName("");
    setPricePerM2("0");
    setColor(DEFAULT_STONE_COLOR);
    setTexture("granito");
  }

  function editMaterial(material: Material) {
    setId(material.id);
    setName(material.name);
    setPricePerM2(String(material.price_per_m2 ?? 0));
    setColor(/^#[0-9a-f]{6}$/i.test(material.color ?? "") ? material.color : DEFAULT_STONE_COLOR);
    setTexture(normalizeStoneTexture(material.texture));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const cleanName = name.trim();
    const numericPrice = Number(pricePerM2);
    if (!cleanName) return;
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error("Informe um preço por m² válido e não negativo.");
      return;
    }
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      toast.error("Selecione uma cor válida para a pedra.");
      return;
    }

    setSaving(true);
    const values = {
      name: cleanName,
      price_per_m2: numericPrice,
      color,
      texture,
    };
    const result = id
      ? await supabase.from("materials").update(values).eq("id", id).select("id").single()
      : await supabase.from("materials").insert(values).select("id").single();
    setSaving(false);

    if (result.error) {
      toast.error(result.error.code === "23505" ? "Esse material já está cadastrado." : "Não foi possível salvar o material.");
      return;
    }

    toast.success(id ? "Material atualizado." : "Material cadastrado.");
    resetForm();
    await onSaved();
  }

  const editor = (
    <>
      <form onSubmit={save} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="material-name">{id ? "Editar material" : "Novo material"}</Label>
          <Input
            id="material-name"
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Granito Preto São Gabriel"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="material-price">Preço por m² (R$)</Label>
            <Input
              id="material-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={pricePerM2}
              onChange={(event) => setPricePerM2(event.target.value)}
              placeholder="0,00"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="material-color">Cor base</Label>
            <div className="flex h-10 items-center gap-2 rounded-md border border-input px-2">
              <input
                id="material-color"
                type="color"
                aria-label="Selecionar cor base da pedra"
                className="size-7 cursor-pointer rounded border-0 bg-transparent p-0"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
              <span className="font-mono text-xs text-muted-foreground">{color.toUpperCase()}</span>
            </div>
          </div>
          <div className="col-span-2 space-y-2">
            <Label htmlFor="material-texture">Textura visual</Label>
            <select
              id="material-texture"
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              value={texture}
              onChange={(event) => setTexture(normalizeStoneTexture(event.target.value))}
            >
              {STONE_TEXTURE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              A cor e o padrão serão aplicados ao tampo, frontões e saias na prévia 3D.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving || !name.trim()}>
            {saving ? "Salvando..." : id ? <><Check className="mr-2 size-4" /> Salvar material</> : <><Plus className="mr-2 size-4" /> Adicionar material</>}
          </Button>
          {id && (
            <Button type="button" variant="ghost" onClick={resetForm} disabled={saving}>
              <X className="mr-2 size-4" /> Cancelar
            </Button>
          )}
        </div>
      </form>

      <div className={`${inline ? "" : "max-h-72 overflow-y-auto"} divide-y divide-border border-t border-border`}>
        {materials.map((material) => (
          <div key={material.id} className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="size-10 shrink-0 rounded-md border border-black/10 shadow-inner"
                style={{ backgroundColor: material.color || DEFAULT_STONE_COLOR }}
                aria-label={`Cor ${material.color || DEFAULT_STONE_COLOR}`}
              />
              <div className="min-w-0">
                <p className="break-words text-sm font-medium">{material.name}</p>
                <p className="text-xs text-muted-foreground">
                  {stoneTextureLabel(material.texture)} · R$ {Number(material.price_per_m2 ?? 0).toFixed(2)}/m²
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title="Editar material"
              aria-label={`Editar material ${material.name}`}
              onClick={() => editMaterial(material)}
            >
              <Pencil />
            </Button>
          </div>
        ))}
        {materials.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum material cadastrado.</p>}
      </div>
    </>
  );

  if (inline) return (
    <section className="max-w-2xl space-y-5 py-4">
      <h2 className="font-display text-xl font-extrabold">Catálogo de materiais</h2>
      {editor}
    </section>
  );

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}><Pencil /> Materiais</Button>
      <Dialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (!nextOpen) resetForm(); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Materiais</DialogTitle>
            <DialogDescription>Cadastre a aparência e o preço de cada pedra usada nos orçamentos.</DialogDescription>
          </DialogHeader>
          {editor}
        </DialogContent>
      </Dialog>
    </>
  );
}
