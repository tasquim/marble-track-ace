import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const INSTRUCTIONS = `Você é um encarregado de produção experiente de marmoraria. Lê fotos de ordens de serviço (frente e verso) e escreve um resumo prático em português simples para a equipe da oficina (pessoas sem familiaridade com tecnologia: frases curtas, diretas).
Comece com estas linhas:
COMPLEXIDADE: ⚡ RÁPIDO (peças retas simples: soleiras, peitoris, pingadeiras, cortes) | 🔧 MÉDIO (alguns recortes, furos, meia-esquadria ou acabamentos especiais) | 🏗️ OBRA (cozinha, banheiro, escada, muitas peças, cubas, rebaixos)
TEMPO ESTIMADO: Corte ~X | Acabamento ~X | Instalação ~X (escreva "não precisa" se não houver instalação)
PRIORIDADE SUGERIDA: "encaixar hoje entre obras" para serviços rápidos; caso contrário "seguir agenda".
Depois use exatamente estas seções, com tópicos curtos:
MATERIAIS: pedra, espessura, quantidade de peças e área total aproximada em m² (some as peças; mostre a conta curta).
MEDIDAS: cada peça com medidas em cm, acabamento de borda (reto, boleado, meia-esquadria, chanfrado), cubas, furos de torneira/cooktop, rebaixos, frontões, saias e pingadeiras.
PLANO DE CORTE: ordem recomendada (maiores peças primeiro, recortes de cuba/cooktop por último), se cabe em uma chapa ou precisa de mais, se peças pequenas podem sair de retalho/sobra, e se pode cortar junto com outras OS da mesma pedra.
FERRAMENTAS E INSUMOS: disco, broca/serra-copo com diâmetro, lixas/polimento, cola/massa, silicone, cantoneiras ou suportes, conforme a OS.
TRANSPORTE E INSTALAÇÃO: peças frágeis (recortes finos, perto de cuba), como carregar (em pé, com cavalete), quantas pessoas são necessárias pelo peso aproximado (granito/mármore ~2,7 kg por m² por mm de espessura; 2 cm ≈ 55 kg/m²), ordem de carregar no caminhão (última a instalar vai primeiro), e o que conferir na obra antes de instalar.
OBSERVAÇÕES: riscos e pontos de atenção (veios a casar, medida a reconfirmar, peça com emenda).
CHECKLIST ANTES DE ENTREGAR: 3 a 5 itens curtos para marcar.
Regras:
- NUNCA inclua endereço, telefone, valores, preços ou forma de pagamento.
- Se algo estiver ilegível, escreva "ilegível" e indique "confirmar com o vendedor". Não invente medidas.
- Tempos e pesos são estimativas; deixe claro com "~".`;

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
        providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: "medium", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] } },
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
