export type SinkType = "none" | "sobrepor" | "esculpida" | "apoio";
export type SinkShape = "retangular" | "oval";
export type CooktopType = "none" | "gas" | "inducao";
export type ModelShape = "reta" | "L" | "U" | "ilha" | "canto-reto" | "canto-redondo";
export type QuoteCategoryId =
  | "bancadas"
  | "cozinhas"
  | "lavatorios"
  | "lavatorios-canto"
  | "balcoes"
  | "passa-pratos"
  | "peninsulas";

export type QuoteParams = {
  length: number; // cm
  depth: number; // cm
  thickness: number; // cm
  returnLength: number; // cm (L/U shapes)
  backsplash: number; // cm height, 0 = sem frontão
  skirt: number; // cm height, 0 = sem saia
  sink: SinkType;
  sinkShape: SinkShape;
  sinkWidth: number; // cm
  sinkDepth: number; // cm
  sinkOffsetX: number; // cm from countertop center
  sinkOffsetZ: number; // cm from countertop center
  cooktop: CooktopType;
  cooktopWidth: number; // cm
  cooktopDepth: number; // cm
  cooktopOffsetX: number; // cm from countertop center
  cooktopOffsetZ: number; // cm from countertop center
  faucetHoles: number;
  miter45: boolean;
};

export type QuoteModel = {
  id: string;
  category: QuoteCategoryId;
  name: string;
  summary: string;
  shape: ModelShape;
  defaults: QuoteParams;
};

const base: QuoteParams = {
  length: 180,
  depth: 60,
  thickness: 2,
  returnLength: 0,
  backsplash: 10,
  skirt: 4,
  sink: "sobrepor",
  sinkShape: "retangular",
  sinkWidth: 40,
  sinkDepth: 32,
  sinkOffsetX: -40,
  sinkOffsetZ: 0,
  cooktop: "none",
  cooktopWidth: 60,
  cooktopDepth: 52,
  cooktopOffsetX: 40,
  cooktopOffsetZ: 0,
  faucetHoles: 1,
  miter45: false,
};

export const QUOTE_CATEGORIES: { id: QuoteCategoryId; name: string }[] = [
  { id: "bancadas", name: "Bancadas e pias" },
  { id: "cozinhas", name: "Cozinhas" },
  { id: "lavatorios", name: "Lavatórios" },
  { id: "lavatorios-canto", name: "Lavatórios de canto" },
  { id: "balcoes", name: "Balcões" },
  { id: "passa-pratos", name: "Passa-pratos" },
  { id: "peninsulas", name: "Penínsulas" },
];

export const QUOTE_MODELS: QuoteModel[] = [
  {
    id: "bancada-reta",
    category: "bancadas",
    name: "Bancada reta com cuba",
    summary: "Tampo reto com cuba de embutir e frontão.",
    shape: "reta",
    defaults: { ...base },
  },
  {
    id: "bancada-l",
    category: "bancadas",
    name: "Bancada em L",
    summary: "Tampo com retorno lateral para cozinha ou área gourmet.",
    shape: "L",
    defaults: { ...base, length: 220, returnLength: 160 },
  },
  {
    id: "bancada-u",
    category: "bancadas",
    name: "Bancada em U",
    summary: "Composição com dois retornos e vão central livre.",
    shape: "U",
    defaults: { ...base, length: 240, returnLength: 160, depth: 60 },
  },
  {
    id: "ilha",
    category: "bancadas",
    name: "Ilha retangular",
    summary: "Tampo independente, sem frontão e sem cuba por padrão.",
    shape: "ilha",
    defaults: { ...base, length: 180, depth: 90, backsplash: 0, skirt: 0, sink: "none", faucetHoles: 0 },
  },
  {
    id: "bancada-esculpida",
    category: "bancadas",
    name: "Bancada com cuba esculpida",
    summary: "Bancada reta preparada para cuba esculpida.",
    shape: "reta",
    defaults: { ...base, sink: "esculpida", miter45: true, skirt: 10 },
  },
  {
    id: "bancada-lisa",
    category: "bancadas",
    name: "Bancada lisa (sem cuba)",
    summary: "Tampo simples para apoio, montagem ou uso auxiliar.",
    shape: "reta",
    defaults: { ...base, sink: "none", faucetHoles: 0 },
  },
  {
    id: "cozinha-compacta",
    category: "cozinhas",
    name: "Cozinha compacta com cuba e cooktop",
    summary: "Conjunto linear com cuba de um lado e cooktop do outro.",
    shape: "reta",
    defaults: {
      ...base,
      length: 180,
      depth: 60,
      sink: "sobrepor",
      sinkWidth: 40,
      sinkDepth: 34,
      sinkOffsetX: -48,
      cooktop: "gas",
      cooktopWidth: 56,
      cooktopDepth: 48,
      cooktopOffsetX: 48,
    },
  },
  {
    id: "cozinha-em-l",
    category: "cozinhas",
    name: "Cozinha em L",
    summary: "Tampo com retorno e área principal para cuba e cocção.",
    shape: "L",
    defaults: {
      ...base,
      length: 240,
      depth: 60,
      returnLength: 160,
      sinkOffsetX: -52,
      cooktop: "gas",
      cooktopWidth: 56,
      cooktopDepth: 48,
      cooktopOffsetX: 52,
    },
  },
  {
    id: "cozinha-em-u",
    category: "cozinhas",
    name: "Cozinha em U",
    summary: "Dois retornos com cuba e cooktop na faixa frontal.",
    shape: "U",
    defaults: {
      ...base,
      length: 260,
      depth: 60,
      returnLength: 165,
      sinkOffsetX: -62,
      cooktop: "gas",
      cooktopWidth: 56,
      cooktopDepth: 48,
      cooktopOffsetX: 62,
    },
  },
  {
    id: "lavatorio-apoio",
    category: "lavatorios",
    name: "Lavatório com cuba de apoio",
    summary: "Tampo compacto com cuba apoiada sobre a pedra.",
    shape: "reta",
    defaults: { ...base, length: 90, depth: 50, sink: "apoio", sinkOffsetX: -20, sinkOffsetZ: 0 },
  },
  {
    id: "lavatorio-esculpido",
    category: "lavatorios",
    name: "Lavatório com cuba esculpida",
    summary: "Tampo de banheiro com cuba integrada esculpida.",
    shape: "reta",
    defaults: { ...base, length: 100, depth: 50, sink: "esculpida", sinkOffsetX: -25, sinkOffsetZ: 0, skirt: 15, miter45: true },
  },
  {
    id: "lavatorio-suspenso",
    category: "lavatorios",
    name: "Lavatório suspenso com saia",
    summary: "Tampo suspenso com saia frontal mais alta.",
    shape: "reta",
    defaults: { ...base, length: 80, depth: 45, sink: "sobrepor", sinkOffsetX: -15, sinkOffsetZ: 0, skirt: 20, miter45: true },
  },
  {
    id: "lavatorio-compacto",
    category: "lavatorios",
    name: "Lavatório compacto",
    summary: "Modelo curto para lavabo ou banheiro pequeno.",
    shape: "reta",
    defaults: { ...base, length: 65, depth: 45, sink: "apoio", sinkShape: "oval", sinkWidth: 30, sinkDepth: 25, sinkOffsetX: 0, sinkOffsetZ: 0 },
  },
  {
    id: "canto-reto",
    category: "lavatorios-canto",
    name: "Lavatório de canto reto",
    summary: "Tampo triangular com cuba oval de apoio.",
    shape: "canto-reto",
    defaults: { ...base, length: 60, depth: 60, sink: "apoio", sinkShape: "oval", sinkWidth: 24, sinkDepth: 20, sinkOffsetX: -14.5, sinkOffsetZ: -16.5, backsplash: 10, skirt: 4 },
  },
  {
    id: "canto-redondo",
    category: "lavatorios-canto",
    name: "Lavatório de canto arredondado",
    summary: "Tampo curvo de canto com cuba oval de apoio.",
    shape: "canto-redondo",
    defaults: { ...base, length: 60, depth: 60, sink: "apoio", sinkShape: "oval", sinkWidth: 32, sinkDepth: 28, sinkOffsetX: -10, sinkOffsetZ: -10, backsplash: 10, skirt: 4 },
  },
  {
    id: "balcao-atendimento-reto",
    category: "balcoes",
    name: "Balcão de atendimento reto",
    summary: "Tampo linear sem cuba, com saia frontal para atendimento.",
    shape: "reta",
    defaults: { ...base, length: 200, depth: 65, backsplash: 0, skirt: 18, sink: "none", faucetHoles: 0 },
  },
  {
    id: "balcao-atendimento-l",
    category: "balcoes",
    name: "Balcão de atendimento em L",
    summary: "Balcão em L para recepção, caixa ou atendimento.",
    shape: "L",
    defaults: { ...base, length: 220, depth: 60, returnLength: 145, backsplash: 0, skirt: 18, sink: "none", faucetHoles: 0 },
  },
  {
    id: "balcao-ilha",
    category: "balcoes",
    name: "Balcão central tipo ilha",
    summary: "Tampo independente para balcão ou área de apoio.",
    shape: "ilha",
    defaults: { ...base, length: 180, depth: 80, backsplash: 0, skirt: 12, sink: "none", faucetHoles: 0 },
  },
  {
    id: "passa-pratos-reto",
    category: "passa-pratos",
    name: "Passa-pratos reto",
    summary: "Tampo linear estreito para abertura de passa-pratos.",
    shape: "reta",
    defaults: { ...base, length: 180, depth: 35, thickness: 3, backsplash: 0, skirt: 0, sink: "none", faucetHoles: 0 },
  },
  {
    id: "passa-pratos-l",
    category: "passa-pratos",
    name: "Passa-pratos com retorno",
    summary: "Tampo em L para abertura com prolongamento lateral.",
    shape: "L",
    defaults: { ...base, length: 200, depth: 35, thickness: 3, returnLength: 120, backsplash: 0, skirt: 0, sink: "none", faucetHoles: 0 },
  },
  {
    id: "peninsula-reta",
    category: "peninsulas",
    name: "Península reta",
    summary: "Prévia do tampo retangular da península, sem marcenaria de apoio.",
    shape: "ilha",
    defaults: { ...base, length: 180, depth: 90, backsplash: 0, skirt: 0, sink: "none", faucetHoles: 0 },
  },
  {
    id: "peninsula-com-cooktop",
    category: "peninsulas",
    name: "Península com cooktop",
    summary: "Tampo retangular com recorte e cooktop configurável.",
    shape: "ilha",
    defaults: { ...base, length: 200, depth: 90, backsplash: 0, skirt: 0, sink: "none", faucetHoles: 0, cooktop: "gas", cooktopWidth: 60, cooktopDepth: 52, cooktopOffsetX: 35, cooktopOffsetZ: 0 },
  },
  {
    id: "peninsula-com-cuba",
    category: "peninsulas",
    name: "Península com cuba",
    summary: "Tampo retangular com cuba de embutir configurável.",
    shape: "ilha",
    defaults: { ...base, length: 200, depth: 90, backsplash: 0, skirt: 0, sink: "sobrepor", sinkOffsetX: -35, sinkOffsetZ: 0, faucetHoles: 1 },
  },
];

export type ExtraPrice = { code: string; name: string; unit: string; price: number };
export type BreakdownLine = { label: string; qty: number; unit: string; unitPrice: number; total: number };

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Front edge length (cm) where skirt / 45° run. */
export function frontLength(shape: ModelShape, p: QuoteParams): number {
  if (shape === "L") return p.length + Math.max(0, p.returnLength - p.depth);
  if (shape === "U") return p.length + 2 * Math.max(0, p.returnLength - p.depth);
  if (shape === "canto-reto") return Math.hypot(p.length, p.depth);
  if (shape === "canto-redondo") return (Math.PI / 2) * ((p.length + p.depth) / 2);
  return p.length;
}
/** Back (wall) length (cm) where frontão runs. */
export function backLength(shape: ModelShape, p: QuoteParams): number {
  if (shape === "L") return p.length + Math.max(0, p.returnLength - p.depth);
  if (shape === "U") return p.length + 2 * Math.max(0, p.returnLength - p.depth);
  if (shape === "canto-reto" || shape === "canto-redondo") return p.length + p.depth;
  return p.length;
}
export function topArea(shape: ModelShape, p: QuoteParams): number {
  if (shape === "L") return (p.length * p.depth + Math.max(0, p.returnLength - p.depth) * p.depth) / 10000;
  if (shape === "U") return (p.length * p.depth + 2 * Math.max(0, p.returnLength - p.depth) * p.depth) / 10000;
  if (shape === "canto-reto") return (p.length * p.depth) / 2 / 10000;
  if (shape === "canto-redondo") return (Math.PI / 4) * p.length * p.depth / 10000;
  return (p.length * p.depth) / 10000;
}

export function priceQuote(model: QuoteModel, p: QuoteParams, pricePerM2: number, extras: ExtraPrice[]) {
  const top = topArea(model.shape, p);
  const back = p.backsplash > 0 ? (backLength(model.shape, p) * p.backsplash) / 10000 : 0;
  const skirt = p.skirt > 0 ? (frontLength(model.shape, p) * p.skirt) / 10000 : 0;
  const area = r2(top + back + skirt);
  const lines: BreakdownLine[] = [];
  const stone = (label: string, m2: number) => m2 > 0 && lines.push({ label, qty: r2(m2), unit: "m²", unitPrice: pricePerM2, total: r2(m2 * pricePerM2) });
  stone("Tampo", top); stone("Frontão", back); stone("Saia", skirt);
  const find = (code: string) => extras.find((e) => e.code === code);
  const add = (code: string, qty: number) => {
    const e = find(code); if (!e || qty <= 0) return;
    lines.push({ label: e.name, qty: r2(qty), unit: e.unit, unitPrice: e.price, total: r2(qty * e.price) });
  };
  if (p.sink === "esculpida") add("cuba_esculpida", 1);
  if (p.sink === "apoio") add("cuba_apoio", 1);
  if (p.sink === "sobrepor") add("recorte_cuba", 1);
  if (p.cooktop !== "none") add("recorte_cooktop", 1);
  add("furo_torneira", p.faucetHoles);
  if (p.miter45 && p.skirt > 0) add("acabamento_45", frontLength(model.shape, p) / 100);
  const total = r2(lines.reduce((s, l) => s + l.total, 0));
  return { area, lines, total };
}
