import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ExtractedWorkOrder = {
  work_order: string; client_name: string; description: string; seller: string;
  due_date: string; job_kind: "obra" | "rapido"; material: string;
  address: string; phone: string; payment_details: string; total_amount: string; notes: string;
  uncertain: string[];
};

const PROMPT = `Você lê fotos (frente e verso) de ordens de serviço manuscritas de marmoraria e extrai os dados.
Responda SOMENTE com um JSON com as chaves: work_order, client_name, description, seller, due_date (AAAA-MM-DD ou ""), job_kind ("obra" para cozinhas/banheiros/escadas/várias peças; "rapido" para soleiras, peitoris, pingadeiras, cortes simples), material (nome da pedra), address, phone, payment_details, total_amount (apenas número com ponto decimal ou ""), notes.
description: resumo curto das peças e medidas. Campo ilegível ou ausente = "". Não invente.
Abreviações comuns de marmoraria: frontão/front. (rodabanca), rodatampo, saia (ex: "saia 4" = saia de 4 cm), 45° (meia-esquadria), cuba esc./esculpida, furo torn. (furo de torneira), pingad. (pingadeira), peit. (peitoril), sol. (soleira), bancada/banc., ilha, nicho, filete, polido/pol., levigado, flameado, bisotê, ml (metro linear), m² ; nomes de pedras abreviados: "S. Gabriel" = Preto São Gabriel, "Ubat." = Verde Ubatuba, "Itaún." = Branco Itaúnas etc.
Medidas: escreva no formato "comprimento x largura" em cm ou m como estiver na ficha (ex: "Bancada 2,10 x 0,60 + frontão 10 cm"). Datas na ficha estão em formato brasileiro DIA/MÊS (ex: 18/11 = 18 de novembro); se faltar o ano use o ano atual informado. Valores em reais: "1.250,00" = 1250.00.
Inclua também "uncertain": lista com os nomes das chaves que você não conseguiu ler com segurança (letra difícil, borrado, cortado, ambíguo ou ausente).`;

// Manager-only: reads a handwritten OS photo and returns suggested form fields for review.
export const extractWorkOrderFields = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { images: string[] }) => {
    if (!Array.isArray(input?.images) || input.images.length < 1 || input.images.length > 2) throw new Error("Envie 1 ou 2 fotos.");
    for (const img of input.images) if (typeof img !== "string" || !img.startsWith("data:image/") || img.length > 6_000_000) throw new Error("Foto inválida.");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isManager } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "manager" });
    if (!isManager) throw new Error("Apenas gestores.");
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { fields: null, error: "IA não configurada." };
    const { createOpenAI } = await import("@ai-sdk/openai");
    const { generateText } = await import("ai");
    const provider = createOpenAI({ baseURL: "https://ai.gateway.lovable.dev/v1", apiKey, headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" } });
    const { data: materialRows } = await context.supabase.from("materials").select("name").order("name");
    const catalog = (materialRows ?? []).map((m) => m.name);
    const today = new Date().toISOString().slice(0, 10);
    const system = `${PROMPT}
Hoje é ${today}.
Materiais cadastrados na marmoraria (use EXATAMENTE um destes nomes em "material" quando a pedra da ficha corresponder, inclusive por abreviação; se não corresponder a nenhum, escreva o nome lido e inclua "material" em uncertain):
${catalog.map((n) => `- ${n}`).join("\n") || "(nenhum)"}`;
    const content: ({ type: "text"; text: string } | { type: "image"; image: string })[] = [];
    data.images.forEach((image, i) => { content.push({ type: "text", text: i === 0 ? "Foto FRENTE:" : "Foto VERSO:" }); content.push({ type: "image", image }); });
    try {
      const result = await generateText({
        model: provider.responses("openai/gpt-6-astra"), system, messages: [{ role: "user", content }], maxRetries: 0,
        providerOptions: { openai: { store: false } },
      });
      const match = result.text.match(/\{[\s\S]*\}/);
      if (!match) return { fields: null, error: "A IA não conseguiu ler a OS." };
      const raw = JSON.parse(match[0]) as Record<string, unknown>;
      const s = (k: string) => (typeof raw[k] === "string" || typeof raw[k] === "number" ? String(raw[k]).trim() : "");
      const fields: ExtractedWorkOrder = {
        work_order: s("work_order"), client_name: s("client_name"), description: s("description"), seller: s("seller"),
        due_date: /^\d{4}-\d{2}-\d{2}$/.test(s("due_date")) ? s("due_date") : "",
        job_kind: s("job_kind") === "rapido" ? "rapido" : "obra", material: s("material"),
        address: s("address"), phone: s("phone"), payment_details: s("payment_details"),
        total_amount: /^\d+(\.\d+)?$/.test(s("total_amount")) ? s("total_amount") : "", notes: s("notes"),
        uncertain: [],
      };
      const keys = Object.keys(fields).filter((k) => k !== "uncertain" && k !== "job_kind");
      const listed = Array.isArray(raw["uncertain"]) ? raw["uncertain"].filter((k): k is string => typeof k === "string") : [];
      fields.uncertain = keys.filter((k) => listed.includes(k) || !(fields as Record<string, unknown>)[k]);
      if (listed.includes("job_kind")) fields.uncertain.push("job_kind");
      // Measures, values and payment always need manual confirmation.
      for (const k of ["description", "total_amount", "payment_details"]) if (!fields.uncertain.includes(k)) fields.uncertain.push(k);
      if (fields.material && !catalog.some((n) => n.toLowerCase() === fields.material.toLowerCase()) && !fields.uncertain.includes("material")) fields.uncertain.push("material");
      return { fields, error: null };
    } catch (error) {
      console.error("extract failed", error);
      const status = (error as { statusCode?: number })?.statusCode;
      return { fields: null, error: status === 402 ? "Créditos de IA esgotados." : status === 429 ? "Muitas solicitações, tente em instantes." : "Falha ao ler a foto." };
    }
  });
