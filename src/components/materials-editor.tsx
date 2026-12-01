import { useState, type FormEvent } from "react";
import { Pencil, Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Material } from "@/lib/production";
import { QuotePriceSettings } from "@/components/quote-price-settings";

export function MaterialsEditor({ materials, onSaved, inline = false }: { materials: Material[]; onSaved: () => Promise<void>; inline?: boolean }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const result = id ? await supabase.from("materials").update({ name: name.trim() }).eq("id", id).select("id").single()
      : await supabase.from("materials").insert({ name: name.trim() }).select("id").single();
    setSaving(false);
    if (result.error) { toast.error(result.error.code === "23505" ? "Esse material já está cadastrado." : "Não foi possível salvar o material."); return; }
    toast.success(id ? "Material atualizado." : "Material cadastrado.");
    setId(null); setName(""); await onSaved();
  }
  const editor = <>
        <form onSubmit={save} className="space-y-2">
          <Label htmlFor="material-name">{id ? "Editar material" : "Novo material"}</Label>
          <div className="flex gap-2"><Input id="material-name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome do material" />
            <Button type="submit" size="icon" disabled={saving} aria-label={id ? "Salvar material" : "Adicionar material"} title={id ? "Salvar material" : "Adicionar material"}>{id ? <Check /> : <Plus />}</Button>
            {id && <Button type="button" variant="ghost" size="icon" aria-label="Cancelar edição" onClick={() => { setId(null); setName(""); }}><X /></Button>}
          </div>
        </form>
        <div className={`${inline ? "" : "max-h-72 overflow-y-auto"} divide-y divide-border border-t border-border`}>
          {materials.map((material) => <div key={material.id} className="flex items-center justify-between gap-3 py-2"><span className="break-words text-sm">{material.name}</span><Button variant="ghost" size="icon" title="Editar material" aria-label={`Editar material ${material.name}`} onClick={() => { setId(material.id); setName(material.name); }}><Pencil /></Button></div>)}
          {materials.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum material cadastrado.</p>}
        </div>
  </>;
  if (inline) return <section className="max-w-2xl space-y-5 py-4">
    <h2 className="font-display text-xl font-extrabold">Catálogo de materiais</h2>
    {editor}
    <QuotePriceSettings materials={materials} onSaved={onSaved} />
  </section>;
  return <>
    <Button type="button" variant="outline" onClick={() => setOpen(true)}><Pencil /> Materiais</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>Materiais</DialogTitle><DialogDescription>Catálogo de materiais da produção.</DialogDescription></DialogHeader>
        {editor}
      </DialogContent>
    </Dialog>
  </>;
}