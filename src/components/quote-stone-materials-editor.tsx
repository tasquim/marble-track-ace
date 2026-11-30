import { useState, type ChangeEvent, type FormEvent } from "react";
import { Check, Pencil, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { normalizeStoneType, stonePhotoCredit, STONE_TYPE_OPTIONS, type QuoteStoneMaterial, type StoneType } from "@/lib/stone-catalog";

export function QuoteStoneMaterialsEditor({
  materials,
  onSaved,
}: {
  materials: QuoteStoneMaterial[];
  onSaved: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [pricePerM2, setPricePerM2] = useState("0");
  const [stoneType, setStoneType] = useState<StoneType>("granito");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoSource, setPhotoSource] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  function resetForm() {
    setId(null);
    setName("");
    setPricePerM2("0");
    setStoneType("granito");
    setPhotoUrl("");
    setPhotoSource("");
  }

  function editMaterial(material: QuoteStoneMaterial) {
    setId(material.id);
    setName(material.name);
    setPricePerM2(String(material.price_per_m2 ?? 0));
    setStoneType(normalizeStoneType(material.stone_type));
    setPhotoUrl(material.photo_url ?? "");
    setPhotoSource(material.photo_source ?? "");
  }

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Use uma imagem JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("A foto deve ter no máximo 10 MB.");
      return;
    }

    setUploading(true);
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${crypto.randomUUID()}.${extension}`;
    const result = await supabase.storage.from("stone-material-photos").upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });
    setUploading(false);

    if (result.error) {
      toast.error("Não foi possível enviar a foto. Confira a migration 0018 e se você está logado como gestor.");
      return;
    }

    const url = supabase.storage.from("stone-material-photos").getPublicUrl(path).data.publicUrl;
    setPhotoUrl(url);
    setPhotoSource("Foto enviada pela marmoraria");
    toast.success("Foto enviada. Salve a pedra para atualizar o catálogo 3D.");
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
    if (photoUrl.trim() && !/^https?:\/\//i.test(photoUrl.trim())) {
      toast.error("Informe um endereço de foto válido.");
      return;
    }

    setSaving(true);
    const values = {
      name: cleanName,
      price_per_m2: numericPrice,
      stone_type: stoneType,
      photo_url: photoUrl.trim() || null,
      photo_source: photoSource.trim() || null,
    };
    const result = id
      ? await supabase.from("quote_stone_materials").update(values).eq("id", id).select("id").single()
      : await supabase.from("quote_stone_materials").insert(values).select("id").single();
    setSaving(false);

    if (result.error) {
      toast.error(result.error.code === "23505" ? "Essa pedra já está cadastrada no catálogo 3D." : "Não foi possível salvar a pedra. Confira se a migration 0018 foi aplicada.");
      return;
    }

    toast.success(id ? "Pedra atualizada no catálogo 3D." : "Pedra adicionada ao catálogo 3D.");
    resetForm();
    await onSaved();
  }

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Pencil className="mr-2 size-4" /> Gerenciar pedras
      </Button>
      <Dialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (!nextOpen) resetForm(); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Catálogo de pedras dos Orçamentos 3D</DialogTitle>
            <DialogDescription>
              Este catálogo é separado dos materiais usados na agenda e na produção. As fotos são referências visuais; substitua pela imagem da chapa que sua marmoraria utiliza.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={save} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="quote-stone-name">{id ? "Editar pedra" : "Nova pedra"}</Label>
              <Input
                id="quote-stone-name"
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Preto São Gabriel"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="quote-stone-price">Preço por m² (R$)</Label>
                <Input
                  id="quote-stone-price"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={pricePerM2}
                  onChange={(event) => setPricePerM2(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-stone-type">Tipo de pedra</Label>
                <select
                  id="quote-stone-type"
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  value={stoneType}
                  onChange={(event) => setStoneType(normalizeStoneType(event.target.value))}
                >
                  {STONE_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border p-3">
              <Label htmlFor="quote-stone-photo-url">Foto da chapa</Label>
              {photoUrl ? (
                <img src={photoUrl} alt={`Foto de ${name || "pedra"}`} className="h-40 w-full rounded-md border object-cover" loading="lazy" />
              ) : (
                <div className="flex h-32 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                  Nenhuma foto cadastrada
                </div>
              )}
              <Input
                id="quote-stone-photo-url"
                type="url"
                value={photoUrl}
                onChange={(event) => {
                  setPhotoUrl(event.target.value);
                  setPhotoSource("Imagem externa cadastrada pela marmoraria");
                }}
                placeholder="https://..."
              />
              <input
                id="quote-stone-photo-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={(event) => void uploadPhoto(event)}
              />
              <label
                htmlFor="quote-stone-photo-upload"
                className={`inline-flex h-9 cursor-pointer items-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted ${uploading ? "pointer-events-none opacity-50" : ""}`}
              >
                <Upload className="mr-2 size-4" /> {uploading ? "Enviando foto..." : "Enviar foto do computador"}
              </label>
              {photoSource && (
                <p className="text-xs text-muted-foreground">
                  Origem: {stonePhotoCredit(photoSource)}
                  {photoSource.startsWith("http") && <> · <a href={photoSource} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">ver fonte</a></>}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Use JPG, PNG ou WebP de até 10 MB. Uma foto nítida e sem objetos por cima da chapa produz o melhor resultado.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving || uploading || !name.trim()}>
                {saving ? "Salvando..." : id ? <><Check className="mr-2 size-4" /> Salvar pedra</> : <><Plus className="mr-2 size-4" /> Adicionar pedra</>}
              </Button>
              {id && (
                <Button type="button" variant="ghost" onClick={resetForm} disabled={saving || uploading}>
                  <X className="mr-2 size-4" /> Cancelar
                </Button>
              )}
            </div>
          </form>

          <div className="space-y-4 border-t pt-4">
            {STONE_TYPE_OPTIONS.map((type) => {
              const items = materials.filter((material) => normalizeStoneType(material.stone_type) === type.value);
              if (!items.length) return null;
              return (
                <section key={type.value} className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{type.label}s ({items.length})</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {items.map((material) => (
                      <div key={material.id} className="flex items-center gap-3 rounded-md border p-2">
                        {material.photo_url ? (
                          <img src={material.photo_url} alt="" className="h-14 w-20 shrink-0 rounded border object-cover" loading="lazy" />
                        ) : (
                          <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded border border-dashed text-[10px] text-muted-foreground">Sem foto</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium" title={material.name}>{material.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {Number(material.price_per_m2 ?? 0) > 0 ? `R$ ${Number(material.price_per_m2).toFixed(2)}/m²` : "Preço a cadastrar"}
                          </p>
                        </div>
                        <Button type="button" variant="ghost" size="icon" title="Editar pedra" aria-label={`Editar ${material.name}`} onClick={() => editMaterial(material)}>
                          <Pencil />
                        </Button>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
            {materials.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma pedra cadastrada. Aplique a migration 0018 para carregar o catálogo inicial.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
