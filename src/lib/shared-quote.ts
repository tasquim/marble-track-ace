import { z } from "zod";
import { QUOTE_MODELS, quotePieceNames } from "@/lib/quote-pricing";

export const shareToken = z.string().regex(/^[a-f0-9]{64}$/);
export const QUOTE_PUBLIC_ORIGIN = "https://marble-track-ace.lovable.app";
const measure = z.number().finite().min(0).max(10000);
export const sharedProjectSchema = z.object({
  clientName: z.string(), modelId: z.string(),
  params: z.object({
    length: measure.positive(), depth: measure.positive(), thickness: measure.positive(),
    returnLength: measure, leftReturnLength: measure.optional(), rightReturnLength: measure.optional(),
    backsplash: measure, skirt: measure, sideSkirt: measure.default(0),
    sink: z.enum(["none", "sobrepor", "embutir", "semi-encaixe", "esculpida", "apoio", "corrida"]),
    sinkCount: z.number().int().min(1).max(6).default(1),
    sinkShape: z.enum(["redonda", "oval", "retangular", "organica"]).default("redonda"),
    faucetHoles: z.number().int().min(0).max(6), miter45: z.boolean(),
    height: measure.default(80), steps: z.number().int().min(1).max(20).default(4),
    risers: z.boolean().default(true), shelf: z.boolean().default(false),
  }),
  area: z.number().finite().nonnegative(), total: z.number().finite().nonnegative(),
  lines: z.array(z.object({ label: z.string(), qty: z.number().finite().nonnegative(),
    unit: z.string(), unitPrice: z.number().finite().nonnegative(), total: z.number().finite().nonnegative() })),
  materialName: z.string(), stoneReference: z.string().nullable(),
  width: measure.positive(), height: measure.positive(), finish: z.string(),
});
export type SharedProject = z.infer<typeof sharedProjectSchema>;
export function parseSharedProject(raw: unknown) {
  const result = sharedProjectSchema.safeParse(raw);
  if (!result.success) return null;
  const model = QUOTE_MODELS.find((model) => model.id === result.data.modelId);
  return model ? { ...result.data, lines: quotePieceNames(model, result.data.lines) } : null;
}
export function canApproveProject(project: SharedProject) {
  return project.total > 0 && project.lines.length > 0 && project.lines.every((line) => line.unitPrice > 0);
}
export function quoteShareUrl(origin: string, token: string) {
  return `${new URL(origin).origin}/orcamento/${shareToken.parse(token)}`;
}