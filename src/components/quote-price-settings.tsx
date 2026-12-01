import { useEffect, useState } from "react";
import { Check, Pencil, X } from "lucide-react";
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
    [color, setColor] = useState("#8a8580"),
    [texture, setTexture] = useState("granito"),
    [saving, setSaving] = useState(false);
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
    const { error } = await supabase
      .from("materials")
      .update({ price_per_m2: Number(price), color, texture })
      .eq("id", editing.id);
    setSaving(false);
    if (error) {
      toast.error("Não foi possível salvar o preço.");
      return;
    }
    setEditing(null);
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
              <Label htmlFor="stone-color">Cor da pedra</Label>
              <Input
                id="stone-color"
                className="h-10 p-1"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Textura</Label>
              <Select value={texture} onValueChange={setTexture}>
                <SelectTrigger aria-label="Textura da pedra">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="granito">Granito</SelectItem>
                  <SelectItem value="marmore">Mármore</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={saveMaterial}
              disabled={saving || !Number.isFinite(Number(price)) || Number(price) < 0}
            >
              <Check />
              Salvar preço
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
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
                {money(m.price_per_m2)} / m² · {m.texture === "marmore" ? "Mármore" : "Granito"}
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
                setColor(m.color);
                setTexture(m.texture);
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
