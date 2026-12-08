import { describe, expect, it } from "vitest";
import { canApproveProject, parseSharedProject, quoteShareUrl, shareToken } from "@/lib/shared-quote";
import { QUOTE_MODELS } from "@/lib/quote-pricing";

const model = QUOTE_MODELS.find((m) => m.id === "bancada-reta");
if (!model) throw new Error("Modelo ausente");
const snapshot = { clientName: "Cliente do orçamento", modelId: model.id, params: model.defaults,
  area: 1.5, total: 750, lines: [{ label: "Tampo", qty: 1.5, unit: "m²", unitPrice: 500, total: 750 }],
  materialName: "Preto São Gabriel", stoneReference: null, width: 300, height: 200, finish: "polido" };
describe("Orçamento por link", () => {
  it("expõe somente o projeto e valores, nunca telefone, observações ou autoria", () => {
    const project = parseSharedProject({ ...snapshot, phone: "11999999999", notes: "Pagamento interno", created_by: "gestor", slabPhoto: "privado.jpg", params: { ...snapshot.params, address: "Endereço privado" } });
    expect(project?.total).toBe(750);
    expect(project).not.toHaveProperty("phone"); expect(project).not.toHaveProperty("notes");
    expect(project).not.toHaveProperty("created_by"); expect(project).not.toHaveProperty("slabPhoto");
    expect(project?.params).not.toHaveProperty("address");
  });
  it("mantém o valor salvo independentemente de novos preços", () => {
    expect(parseSharedProject(snapshot)?.lines[0]?.unitPrice).toBe(500);
    expect(parseSharedProject(snapshot)?.total).toBe(750);
  });
  it("leva a saia lateral ao cliente e preserva links antigos sem esse campo", () => {
    expect(parseSharedProject({ ...snapshot, params: { ...snapshot.params, sideSkirt: 12 } })?.params.sideSkirt).toBe(12);
    const legacyParams = Object.fromEntries(Object.entries(snapshot.params).filter(([key]) => key !== "sideSkirt"));
    expect(parseSharedProject({ ...snapshot, params: legacyParams })?.params.sideSkirt).toBe(0);
  });
  it("rejeita identificadores previsíveis e exige o token exclusivo", () => {
    expect(shareToken.safeParse("bancada-reta").success).toBe(false);
    expect(shareToken.safeParse("1234").success).toBe(false);
    const token = "ab".repeat(32);
    expect(quoteShareUrl("https://marble-track-ace.lovable.app", token)).toBe(`https://marble-track-ace.lovable.app/orcamento/${token}`);
  });
  it("aprova somente orçamentos com valores preenchidos", () => {
    const project = parseSharedProject(snapshot);
    if (!project) throw new Error("Snapshot inválido");
    expect(canApproveProject(project)).toBe(true);
    expect(canApproveProject({ ...project, total: 0 })).toBe(false);
    expect(canApproveProject({ ...project, lines: [{ ...snapshot.lines[0], label: "Extra", qty: 1, unit: "un", unitPrice: 0, total: 0 }] })).toBe(false);
  });
  it("recusa modelos desconhecidos e dimensões inválidas", () => {
    expect(parseSharedProject({ ...snapshot, modelId: "desconhecido" })).toBeNull();
    expect(parseSharedProject({ ...snapshot, params: { ...snapshot.params, length: -1 } })).toBeNull();
  });
});