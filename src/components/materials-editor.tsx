import { useState, type ChangeEvent, type FormEvent } from "react";
import { Pencil, Plus, Check, X, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Material } from "@/lib/production";
import { normalizeStoneType, STONE_TYPE_OPTIONS, stonePhotoCredit, stoneTypeLabel, type StoneType } from "@/lib/stone-catalog";

export function MaterialsEditor({ materials, onSaved, inline = false }: { materials: Material[]; onSaved: () => Promise<void>; inline?: boolean }) {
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

  function editMaterial(material: Material) {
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
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem.");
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
      toast.error("Não foi possível enviar a foto. Confira se a migration 0018 foi aplicada e se você está logado como gestor.");
      return;
    }

    const publicUrl = supabase.storage.from("stone-material-photos").getPublicUrl(path).data.publicUrl;
    setPhotoUrl(publicUrl);
    setPhotoSource("Foto enviada pela marmoraria");
    toast.success("Foto enviada. Salve o material para aplicar ao catálogo.");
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
      ? await supabase.from("materials").update(values).eq("id", id).select("id").single()
      : await supabase.from("materials").insert(values).select("id").single();
    setSaving(false);

    if (result.error) {
      toast.error(result.error.code === "23505" ? "Esse material já está cadastrado." : "Não foi possível salvar o material. Verifique se a migration 0018 foi aplicada.");
      return;
    }

    toast.success(id ? "Pedra atualizada." : "Pedra cadastrada.");
    resetForm();
    await onSaved();
  }

  const editor = (
    <>
      <form onSubmit={save} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="material-name">{id ? "Editar pedra" : "Nova pedra"}</Label>
          <Input
            id="material-name"
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Preto São Gabriel"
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
            <Label htmlFor="material-stone-type">Tipo de pedra</Label>
            <select
              id="material-stone-type"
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
          <Label htmlFor="material-photo-url">Foto real / foto de referência da chapa</Label>
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={`Foto da pedra ${name || "selecionada"}`}
              className="h-36 w-full rounded-md border object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-28 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
              Nenhuma foto cadastrada
            </div>
          )}
          <Input
            id="material-photo-url"
            type="url"
            value={photoUrl}
            onChange={(event) => {
              setPhotoUrl(event.target.value);
              setPhotoSource("Imagem externa cadastrada pela marmoraria");
            }}
            placeholder="https://..."
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="material-photo-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => void uploadPhoto(event)}
            />
            <label
              htmlFor="material-photo-upload"
              className={`inline-flex h-9 cursor-pointer items-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted ${uploading ? "pointer-events-none opacity-50" : ""}`}
            >
              <Upload className="mr-2 size-4" /> {uploading ? "Enviando..." : "Escolher foto do computador"}
            </label>
          </div>
          {photoSource && (
            <p className="text-xs text-muted-foreground">
              Origem: {stonePhotoCredit(photoSource)}
              {photoSource.startsWith("http") && <> · <a href={photoSource} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">ver catálogo de origem</a></>}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            A foto é aplicada diretamente à superfície 3D. Para maior fidelidade, prefira uma foto nítida da chapa inteira, sem objetos ou reflexos.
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

      <div className={`${inline ? "" : "max-h-96 overflow-y-auto"} divide-y divide-border border-t border-border`}>
        {STONE_TYPE_OPTIONS.map((type) => {
          const items = materials.filter((material) => normalizeStoneType(material.stone_type) === type.value);
          if (!items.length) return null;
          return (
            <div key={type.value} className="py-3">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{type.label}s</h3>
              <div className="space-y-2">
                {items.map((material) => (
                  <div key={material.id} className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {material.photo_url ? (
                        <img src={material.photo_url} alt="" className="size-12 shrink-0 rounded-md border object-cover" loading="lazy" />
                      ) : (
                        <div className="size-12 shrink-0 rounded-md border border-dashed" />
                      )}
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium">{material.name}</p>
                        <p className="text-xs text-muted-foreground">R$ {Number(material.price_per_m2 ?? 0).toFixed(2)}/m²</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar pedra"
                      aria-label={`Editar pedra ${material.name}`}
                      onClick={() => editMaterial(material)}
                    >
                      <Pencil />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {materials.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma pedra cadastrada.</p>}
      </div>
    </>
  );

  if (inline) return (
    <section className="max-w-2xl space-y-5 py-4">
      <h2 className="font-display text-xl font-extrabold">Catálogo de pedras</h2>
      {editor}
    </section>
  );

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}><Pencil /> Pedras</Button>
      <Dialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (!nextOpen) resetForm(); }}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Catálogo de pedras</DialogTitle>
            <DialogDescription>Cadastre o nome comercial, preço e foto de cada material.</DialogDescription>
          </DialogHeader>
          {editor}
        </DialogContent>
      </Dialog>
    </>
  );
}
