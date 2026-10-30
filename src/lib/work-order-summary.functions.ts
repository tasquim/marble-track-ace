import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const INSTRUCTIONS = `Você lê fotos de ordens de serviço (frente e verso) de uma marmoraria e escreve um resumo curto em português para a equipe da oficina.
Comece com uma linha de classificação, escolhendo uma:
COMPLEXIDADE: ⚡ RÁPIDO (peças retas simples, ex.: soleiras, peitoris, cortes) | 🔧 MÉDIO (alguns recortes, furos ou acabamentos) | 🏗️ OBRA (cozinha, banheiro, escada, muitas peças, cubas, rebaixos)
TEMPO ESTIMADO DE OFICINA: (ex.: "cerca de 2h", "1 dia")
Depois use exatamente estas seções, com tópicos curtos:
MATERIAIS:
MEDIDAS:
OBSERVAÇÕES:
LOGÍSTICA:
Em MEDIDAS inclua peças, pedras, espessuras, medidas (cm), acabamentos, cubas, furos, rebaixos e frontões.
Em LOGÍSTICA dê 2 a 4 dicas práticas: ordem de corte, se dá para aproveitar sobra/retalho ou cortar junto com outras peças da mesma pedra, ferramentas/acabamentos necessários, cuidados no transporte e se precisa de mais de uma pessoa para carregar.
NUNCA inclua endereço, telefone, valores, preços ou forma de pagamento.
Se algo estiver ilegível, escreva "ilegível". Não invente informações; a estimativa de tempo é aproximada.`;

// Manager-only: drafts a summary from the OS photos; it stays hidden until a manager approves it.
export const generateWorkOrderSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { jobId: string }) => {
    if (typeof input?.jobId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.jobId)) throw new Error("Serviço inválido.");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isManager } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "manager" });
    if (!isManager) throw new Error("Apenas gestores.");
    const { data: job } = await context.supabase.from("production_jobs").select("id, photo_url, photo_back_url").eq("id", data.jobId).maybeSingle();
    if (!job || (!job.photo_url && !job.photo_back_url)) return { draft: null, error: "Anexe a foto da OS primeiro." };

    const content: ({ type: "text"; text: string } | { type: "file"; data: Uint8Array; mediaType: string })[] = [];
    for (const [label, path] of [["FRENTE", job.photo_url], ["VERSO", job.photo_back_url]] as const) {
      if (!path) continue;
      const { data: blob } = await context.supabase.storage.from("work-orders").download(path);
      if (blob) { content.push({ type: "text", text: `Foto ${label}:` }); content.push({ type: "file", data: new Uint8Array(await blob.arrayBuffer()), mediaType: blob.type?.startsWith("image/") ? blob.type : "image/jpeg" }); }
    }
    if (!content.length) return { draft: null, error: "Não foi possível abrir as fotos." };

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { draft: null, error: "IA não configurada." };
    const { createOpenAI } = await import("@ai-sdk/openai");
    const { streamText } = await import("ai");
    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });
    try {
      const result = streamText({
        model: provider.responses("openai/gpt-6-astra"),
        system: INSTRUCTIONS,
        messages: [{ role: "user", content }],
        maxRetries: 0,
        providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] } },
      });
      const draft = (await result.text).trim();
      if (!draft) return { draft: null, error: "A IA não conseguiu ler a OS." };
      await context.supabase.from("production_jobs").update({ photo_summary_draft: draft }).eq("id", job.id);
      return { draft, error: null };
    } catch (error) {
      console.error("summary failed", error);
      const status = (error as { statusCode?: number })?.statusCode;
      return { draft: null, error: status === 402 ? "Créditos de IA esgotados." : status === 429 ? "Muitas solicitações, tente em instantes." : "Falha ao gerar o resumo." };
    }
  });
