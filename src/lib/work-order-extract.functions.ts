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
    const content: ({ type: "text"; text: string } | { type: "image"; image: string })[] = [];
    data.images.forEach((image, i) => { content.push({ type: "text", text: i === 0 ? "Foto FRENTE:" : "Foto VERSO:" }); content.push({ type: "image", image }); });
    try {
      const result = await generateText({
        model: provider.responses("openai/gpt-6-astra"), system: PROMPT, messages: [{ role: "user", content }], maxRetries: 0,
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
      return { fields, error: null };
    } catch (error) {
      console.error("extract failed", error);
      const status = (error as { statusCode?: number })?.statusCode;
      return { fields: null, error: status === 402 ? "Créditos de IA esgotados." : status === 429 ? "Muitas solicitações, tente em instantes." : "Falha ao ler a foto." };
    }
  });
