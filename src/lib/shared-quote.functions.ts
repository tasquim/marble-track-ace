import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { parseSharedProject, shareToken } from "@/lib/shared-quote";
import { stoneReference } from "@/lib/stone-library";

export const readSharedQuote = createServerFn({ method: "GET" })
  .inputValidator(z.object({ token: z.string() }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    setResponseHeader("Referrer-Policy", "no-referrer");
    if (!shareToken.safeParse(data.token).success) return null;
    const { quotePublicClient, projectRevision } = await import("@/lib/shared-quote.server");
    const { data: raw, error } = await quotePublicClient().rpc("read_shared_quote", { _token: data.token });
    if (error) throw new Error("Não foi possível carregar o orçamento. Tente novamente.");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const source = raw["project"];
    const project = parseSharedProject(source);
    if (!project || !source || typeof source !== "object" || Array.isArray(source)) return null;
    const photo = source["slabPhoto"];
    const inferred = !photo && !project.stoneReference && stoneReference(project.materialName);
    let photoUrl: string | null = stoneReference(project.materialName, project.stoneReference)?.url ?? null;
    if (typeof photo === "string" && photo) {
      // The capability RPC above authorizes this exact photograph; never accept a caller-provided path.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const signed = await supabaseAdmin.storage.from("material-slabs").createSignedUrl(photo, 3600);
      photoUrl = signed.data?.signedUrl ?? null;
      if (photoUrl) {
        const browserUrl = process.env["VITE_SUPABASE_URL"];
        const serverUrl = process.env["SUPABASE_URL"];
        if (browserUrl && serverUrl) photoUrl = photoUrl.replace(serverUrl, browserUrl);
      }
    }
    return { project, photoUrl, width: inferred ? 60 : project.width, height: inferred ? 60 : project.height,
      finish: inferred && project.materialName.toLowerCase().includes("escovado") ? "escovado" : project.finish,
      approvedAt: typeof raw["approvedAt"] === "string" ? raw["approvedAt"] : null,
      revision: await projectRevision(source) };
  });

export const approveSharedQuote = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: shareToken, revision: shareToken, confirmed: z.literal(true) }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { quotePublicClient, projectRevision } = await import("@/lib/shared-quote.server");
    const client = quotePublicClient();
    const { data: raw, error } = await client.rpc("read_shared_quote", { _token: data.token });
    if (error || !raw || typeof raw !== "object" || Array.isArray(raw)) return false;
    const project = raw["project"];
    if (!project || await projectRevision(project) !== data.revision) return false;
    const result = await client.rpc("approve_shared_quote", { _token: data.token, _project: project });
    return !result.error && result.data === true;
  });