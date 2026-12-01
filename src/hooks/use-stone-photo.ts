import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { stoneReference } from "@/lib/stone-library";

/** Private photos never use public storage URLs; references are project-hosted samples. */
export function useStonePhoto(path: string | null | undefined, name: string, reference?: string | null) {
  const [signed, setSigned] = useState<{ path: string; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setError(null);
    if (!path) return;
    async function sign() {
      if (!path) return;
      const result = await supabase.storage.from("material-slabs").createSignedUrl(path, 3600);
      if (!active) return;
      if (result.error) setError("Não foi possível carregar a foto da chapa. Tente novamente.");
      else setSigned({ path, url: result.data.signedUrl });
    }
    void sign();
    const timer = window.setInterval(() => void sign(), 45 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [path]);
  return {
    url: path ? (signed?.path === path ? signed.url : null) : stoneReference(name, reference)?.url ?? null,
    loading: Boolean(path && signed?.path !== path && !error),
    error,
  };
}