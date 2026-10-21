import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getWorkOrderPhotoUrl } from "@/lib/work-order-photo.functions";

export const WORK_ORDER_BUCKET = "work-orders";

type Side = "front" | "back";

export function WorkOrderPhotoDialog({ front, back, open, title, summary, onClose }: { front: string | null; back: string | null; open: boolean; title: string; summary?: string | null; onClose: () => void }) {
  const [side, setSide] = useState<Side>("front");
  const [url, setUrl] = useState<string | null>(null);
  const path = side === "front" ? front ?? back : back ?? front;

  useEffect(() => { setSide(front ? "front" : "back"); }, [front, back, open]);
  useEffect(() => {
    setUrl(null);
    if (!open || !path) return;
    void getWorkOrderPhotoUrl({ data: { path } }).then((result) => setUrl(result.url)).catch(() => setUrl(null));
  }, [path, open]);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-h-[95vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>Ordem de serviço física. Toque na imagem para abrir em tamanho real.</DialogDescription></DialogHeader>
        {front && back && (
          <div className="flex gap-2">
            <Button className="flex-1" variant={side === "front" ? "default" : "outline"} onClick={() => setSide("front")}>Frente</Button>
            <Button className="flex-1" variant={side === "back" ? "default" : "outline"} onClick={() => setSide("back")}>Verso</Button>
          </div>
        )}
        {summary && (
          <div className="border-l-4 border-primary bg-muted p-4">
            <p className="mb-2 text-sm font-bold uppercase text-primary">Resumo da OS (frente e verso)</p>
            <p className="whitespace-pre-wrap text-base leading-relaxed text-foreground">{summary}</p>
          </div>
        )}
        {url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Ordem física (${side === "front" ? "frente" : "verso"}): ${title}`} className="w-full border border-border" /></a> : <p className="py-16 text-center text-muted-foreground">Carregando foto...</p>}
      </DialogContent>
    </Dialog>
  );
}
