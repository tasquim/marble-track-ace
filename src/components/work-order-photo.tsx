import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

export const WORK_ORDER_BUCKET = "work-orders";

export function WorkOrderPhotoDialog({ path, title, onClose }: { path: string | null; title: string; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    setUrl(null);
    if (!path) return;
    void supabase.storage.from(WORK_ORDER_BUCKET).createSignedUrl(path, 3600).then(({ data }) => setUrl(data?.signedUrl ?? null));
  }, [path]);

  return (
    <Dialog open={path !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[95vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>Foto da ordem de serviço física. Toque na imagem para abrir em tamanho real.</DialogDescription></DialogHeader>
        {url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Ordem física: ${title}`} className="w-full border border-border" /></a> : <p className="py-16 text-center text-muted-foreground">Carregando foto...</p>}
      </DialogContent>
    </Dialog>
  );
}
