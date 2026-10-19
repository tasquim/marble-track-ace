import { createServerFn } from "@tanstack/react-start";

// Public: returns a short-lived link only for photos attached to an existing work order.
export const getWorkOrderPhotoUrl = createServerFn({ method: "POST" })
  .inputValidator((input: { path: string }) => {
    if (typeof input?.path !== "string" || !/^[\w-]{1,80}\.[a-z0-9]{1,5}$/i.test(input.path)) throw new Error("Foto inválida.");
    return { path: input.path };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: job } = await supabaseAdmin
      .from("production_jobs")
      .select("id")
      .or(`photo_url.eq.${data.path},photo_back_url.eq.${data.path}`)
      .limit(1)
      .maybeSingle();
    if (!job) return { url: null };
    const { data: signed } = await supabaseAdmin.storage.from("work-orders").createSignedUrl(data.path, 3600);
    return { url: signed?.signedUrl ?? null };
  });
