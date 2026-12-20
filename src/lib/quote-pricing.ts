export type SinkType = "none" | "sobrepor" | "embutir" | "semi-encaixe" | "esculpida" | "apoio" | "corrida";
export type SinkShape = "redonda" | "oval" | "retangular" | "organica";
import { assemblyMiterLength, isAssemblyShape, sideSkirtLength, stonePieces, edgeRuns, edgeLength, outlineArea, topOutline, kitchenOperation } from "@/lib/quote-pieces";

export type ModelShape = "reta" | "L" | "U" | "ponta-chanfrada" | "ponta-redonda" | "cantos-redondos" | "piano" | "piano-duplo" | "cascata" | "prateleira" | "degrau" | "degrau-duplo" | "acoplada" | "gabinete" | "canto-reto" | "canto-redondo" | "redonda" | "vertical" | "nicho" | "escada" | "mesa" | "churrasqueira" | "caixa" | "torre";

export type QuoteParams = {
  length: number; // cm
  depth: number; // cm
  thickness: number; // cm
  returnLength: number; // cm (L/acoplada and legacy U)
  leftReturnLength?: number | undefined; // cm (U; legacy quotes fall back to returnLength)
  rightReturnLength?: number | undefined; // cm (U; legacy quotes fall back to returnLength)
  backsplash: number; // cm height, 0 = sem frontão
  skirt: number; // cm height, 0 = sem saia frontal
  sideSkirt: number; // cm height on both free sides, 0 = sem saia lateral
  sink: SinkType;
  sinkCount?: number | undefined; // physical basins; a continuous trough always has one
  sinkShape?: SinkShape | undefined;
  faucetHoles: number;
  miter45: boolean;
  height?: number; // cm; total height, except stairs where it is one step's height
  steps?: number;
  risers?: boolean;
  shelf?: boolean;
};

export type QuoteModel = {
  id: string;
  category: (typeof QUOTE_CATEGORIES)[number]["id"];
  name: string;
  shape: ModelShape;
  defaults: QuoteParams;
  counter?: {
    supports?: "right" | "both";
    cladding?: "front" | "both";
    corner45?: boolean;
    passage?: boolean;
    twoLevels?: boolean;
    cooktop?: boolean;
    freestanding?: boolean;
    estimatedMeasures?: boolean;
  };
  kitchen?: { base: "armario" | "alvenaria" | "suspensa" | "pedra"; feature?: "escorredor" | "calha" | "churrasqueira" | "lavadora" | "bracinho" | "cooktop" };
  bathroom?: {
    base: "gabinete" | "suspenso" | "pes-inox" | "mao-francesa" | "nenhum";
    mirror?: boolean | "corrido";
    towel?: boolean;
    wallFaucet?: boolean;
    accessible?: boolean;
    sinkPosition?: "esquerda" | "direita";
  };
};

const base: QuoteParams = {
  length: 180,
  depth: 60,
  thickness: 2,
  returnLength: 0,
  backsplash: 10,
  skirt: 4,
  sideSkirt: 0,
  sink: "sobrepor",
  sinkCount: 1,
  sinkShape: "redonda",
  faucetHoles: 1,
  miter45: false,
  height: 80,
  steps: 4,
  risers: true,
  shelf: false,
};

export const QUOTE_CATEGORIES = [
  { id: "bancadas", name: "Bancadas e pias" },
  { id: "lavatorios", name: "Lavatórios" },
  { id: "lavatorios-canto", name: "Lavatórios de canto" },
  { id: "bancadas-coletivas", name: "Bancadas coletivas" },
  { id: "lavatorios-especiais", name: "Lavatórios especiais" },
  { id: "passa-pratos", name: "Passa-pratos" },
  { id: "balcoes", name: "Balcões sobre mureta" },
  { id: "lavatorios-caixa", name: "Lavatórios caixa e de torre" },
  { id: "soleiras", name: "Soleiras" },
  { id: "peitoris", name: "Peitoris" },
  { id: "rodapes", name: "Rodapés" },
  { id: "nichos", name: "Nichos" },
  { id: "lavanderia", name: "Lavanderia" },
  { id: "filetes", name: "Filetes e baguetes" },
  { id: "ilhas", name: "Ilhas e penínsulas" },
  { id: "cubas", name: "Cubas esculpidas" },
  { id: "escadas", name: "Escadas" },
  { id: "churrasqueira", name: "Churrasqueira e forno" },
  { id: "mesas", name: "Tampos de mesa e móveis" },
  { id: "pingadeiras", name: "Pingadeiras e capas" },
] as const;

export const QUOTE_MODELS: QuoteModel[] = [
  {
    id: "bancada-reta",
    category: "bancadas",
    name: "Bancada reta com cuba",
    shape: "reta",
    defaults: { ...base },
  },
  {
    id: "bancada-l",
    category: "bancadas",
    name: "Bancada em L",
    shape: "L",
    defaults: { ...base, length: 220, returnLength: 160 },
  },
  {
    id: "bancada-esculpida",
    category: "bancadas",
    name: "Bancada com cuba esculpida",
    shape: "reta",
    defaults: { ...base, sink: "esculpida", miter45: true, skirt: 10 },
  },
  {
    id: "bancada-lisa",
    category: "bancadas",
    name: "Bancada lisa (sem cuba)",
    shape: "reta",
    defaults: { ...base, sink: "none", faucetHoles: 0 },
  },
  {
    id: "lavatorio-apoio",
    category: "lavatorios",
    name: "Lavatório com cuba de apoio",
    shape: "reta",
    defaults: { ...base, length: 90, depth: 50, sink: "apoio" },
  },
  {
    id: "lavatorio-esculpido",
    category: "lavatorios",
    name: "Lavatório com cuba esculpida",
    shape: "reta",
    defaults: { ...base, length: 100, depth: 50, sink: "esculpida", skirt: 15, miter45: true },
  },
  {
    id: "lavatorio-suspenso",
    category: "lavatorios",
    name: "Lavatório suspenso com saia",
    shape: "reta",
    defaults: { ...base, length: 80, depth: 45, sink: "sobrepor", skirt: 20, miter45: true },
  },
  {
    id: "canto-reto",
    category: "lavatorios-canto",
    name: "Lavatório de canto reto",
    shape: "canto-reto",
    defaults: { ...base, length: 60, depth: 60, sink: "apoio", backsplash: 10, skirt: 4 },
  },
  {
    id: "canto-redondo",
    category: "lavatorios-canto",
    name: "Lavatório de canto arredondado",
    shape: "canto-redondo",
    defaults: { ...base, length: 60, depth: 60, sink: "apoio", backsplash: 10, skirt: 4 },
  },
];

const kitchenModels: Array<[string, string, ModelShape, Partial<QuoteParams>, NonNullable<QuoteModel["kitchen"]>]> = [
  ["pia-frontao-alto", "Pia com frontão alto", "reta", { backsplash: 50 }, { base: "armario" }],
  ["bancada-u", "Bancada em U", "U", { length: 260, depth: 60, returnLength: 90, leftReturnLength: 90, rightReturnLength: 90 }, { base: "armario" }],
  ["pia-escorredor", "Pia com escorredor usinado", "reta", {}, { base: "armario", feature: "escorredor" }],
  ["bancada-calha", "Bancada com calha úmida", "reta", { length: 220 }, { base: "armario", feature: "calha" }],
  ["pia-churrasqueira", "Bancada ao lado da churrasqueira", "reta", { length: 200, depth: 65 }, { base: "armario", feature: "churrasqueira" }],
  ["apoio-churrasqueira", "Tampo de apoio da churrasqueira", "reta", { length: 80, depth: 55, sink: "none", faucetHoles: 0, backsplash: 0 }, { base: "armario", feature: "churrasqueira" }],
  ["pia-mesa-acoplada", "Pia com mesa acoplada", "acoplada", { returnLength: 90, height: 85, backsplash: 0 }, { base: "armario" }],
  ["pia-bracinho", "Pia com bracinho (tampo a mais sem armário)", "reta", { length: 200 }, { base: "armario", feature: "bracinho" }],
  ["pia-alvenaria", "Pia sobre base de alvenaria", "reta", {}, { base: "alvenaria" }],
  ["pia-pe-piano", "Pia com pé de piano e saia 45°", "piano", { length: 220, height: 85, skirt: 10, miter45: true }, { base: "armario" }],
  ["pia-chanfrada", "Pia com a ponta chanfrada (passagem)", "ponta-chanfrada", { length: 200 }, { base: "armario" }],
  ["pia-arredondada", "Pia com a ponta arredondada", "ponta-redonda", { length: 200 }, { base: "armario" }],
  ["pia-lavadora", "Pia com vão para máquina de lavar", "reta", { length: 220 }, { base: "armario", feature: "lavadora" }],
  ["pia-kitnet", "Pia pequena de kitnet (1,20 m)", "reta", { length: 120, depth: 55 }, { base: "armario" }],
  ["pia-cuba-pedra", "Pia com cuba esculpida na pedra", "reta", { length: 200, sink: "esculpida", skirt: 10, miter45: true }, { base: "armario" }],
  ["bancada-l-cooktop", "Bancada em L com cuba e cooktop", "L", { length: 260, returnLength: 120 }, { base: "armario", feature: "cooktop" }],
  ["bancada-suspensa-saia", "Bancada suspensa sem armário (com saia)", "reta", { length: 160, skirt: 15, miter45: true }, { base: "suspensa" }],
  ["bancada-gabinete-pedra", "Bancada com gabinete de pedra", "gabinete", { length: 180, height: 85, skirt: 0, miter45: true }, { base: "pedra" }],
];
QUOTE_MODELS.push(...kitchenModels.map(([id, name, shape, defaults, kitchen]) => ({ id, category: "bancadas" as const, name, shape, defaults: { ...base, ...defaults }, kitchen })));

const bathroomModels: Array<[string, QuoteModel["category"], string, ModelShape, Partial<QuoteParams>, NonNullable<QuoteModel["bathroom"]>]> = [
  ["lavatorio-apoio-gabinete", "lavatorios", "Lavatório com cuba de apoio e gabinete", "reta", { length: 100, depth: 50, sink: "apoio", sinkShape: "retangular", skirt: 0 }, { base: "gabinete" }],
  ["lavatorio-suspenso-referencia", "lavatorios", "Lavatório suspenso com saia larga", "reta", { length: 100, depth: 50, sink: "embutir", sinkShape: "retangular", skirt: 20, miter45: true }, { base: "suspenso" }],
  ["lavatorio-canto-gabinete", "lavatorios", "Lavatório de canto com gabinete", "canto-reto", { length: 60, depth: 50, sink: "embutir", sinkShape: "oval", skirt: 0 }, { base: "gabinete" }],
  ["lavatorio-embutir", "lavatorios", "Lavatório com cuba de embutir", "reta", { length: 80, depth: 50, sink: "embutir", sinkShape: "retangular", skirt: 0 }, { base: "gabinete" }],
  ["lavatorio-semi-encaixe", "lavatorios", "Lavatório com cuba semi-encaixe", "reta", { length: 60, depth: 42, sink: "semi-encaixe", sinkShape: "retangular", skirt: 0 }, { base: "gabinete" }],
  ["lavatorio-duplo", "lavatorios", "Lavatório duplo", "reta", { length: 160, depth: 50, sink: "embutir", sinkShape: "retangular", sinkCount: 2, faucetHoles: 2, skirt: 0 }, { base: "gabinete" }],
  ["lavatorio-prateleira", "lavatorios", "Lavatório com prateleira inferior", "prateleira", { length: 100, depth: 50, sink: "apoio", sinkShape: "retangular", height: 30, skirt: 0 }, { base: "nenhum" }],
  ["lavatorio-painel-alto", "lavatorios", "Lavatório com painel alto", "reta", { length: 100, depth: 45, sink: "apoio", sinkShape: "retangular", backsplash: 80, skirt: 0 }, { base: "suspenso" }],
  ["coletiva-degrau-infantil", "bancadas-coletivas", "Bancada coletiva com degrau infantil", "degrau", { length: 350, depth: 85, sink: "embutir", sinkCount: 4, faucetHoles: 4, returnLength: 70, height: 20, skirt: 0 }, { base: "suspenso", mirror: "corrido" }],
  ["coletiva-apoio", "bancadas-coletivas", "Bancada coletiva com cubas de apoio", "reta", { length: 260, depth: 85, sink: "apoio", sinkCount: 4, faucetHoles: 4, skirt: 0 }, { base: "suspenso", mirror: "corrido" }],
  ["coletiva-embutida-espelho", "bancadas-coletivas", "Bancada coletiva com cubas embutidas e espelho corrido", "reta", { length: 260, depth: 85, sink: "embutir", sinkCount: 3, faucetHoles: 3, skirt: 0 }, { base: "suspenso", mirror: "corrido" }],
  ["coletiva-sobrepor", "bancadas-coletivas", "Bancada coletiva com cubas de sobrepor", "reta", { length: 210, depth: 85, sink: "sobrepor", sinkShape: "retangular", sinkCount: 3, faucetHoles: 3, skirt: 0 }, { base: "suspenso", mirror: "corrido" }],
  ["coletiva-esculpidas", "bancadas-coletivas", "Bancada com cubas esculpidas", "reta", { length: 210, depth: 85, sink: "esculpida", sinkShape: "retangular", sinkCount: 3, faucetHoles: 3, skirt: 10, miter45: true }, { base: "suspenso", mirror: "corrido" }],
  ["coletiva-cuba-corrida", "bancadas-coletivas", "Bancada com cuba corrida (escola)", "reta", { length: 300, depth: 80, sink: "corrida", sinkCount: 1, faucetHoles: 4, skirt: 12, miter45: true }, { base: "suspenso", mirror: "corrido" }],
  ["coletiva-infantil-corrida", "bancadas-coletivas", "Bancada infantil com cuba corrida", "reta", { length: 240, depth: 60, sink: "corrida", sinkCount: 1, faucetHoles: 3, skirt: 10, miter45: true }, { base: "suspenso", mirror: "corrido" }],
  ["coletiva-acessivel", "bancadas-coletivas", "Bancada coletiva acessível", "degrau", { length: 350, depth: 85, sink: "embutir", sinkCount: 3, faucetHoles: 3, returnLength: 90, height: 20, skirt: 0 }, { base: "suspenso", mirror: "corrido", accessible: true }],
  ["coletiva-pes-inox", "bancadas-coletivas", "Bancada coletiva com pés de inox", "reta", { length: 210, depth: 85, sink: "embutir", sinkCount: 3, faucetHoles: 3, skirt: 0 }, { base: "pes-inox", mirror: "corrido" }],
  ["coletiva-mao-francesa", "bancadas-coletivas", "Bancada com mão-francesa e cubas redondas de apoio", "reta", { length: 180, depth: 60, sink: "apoio", sinkShape: "redonda", sinkCount: 3, faucetHoles: 3, skirt: 0 }, { base: "mao-francesa", mirror: "corrido" }],
  ["coletiva-degrau-pontas", "bancadas-coletivas", "Bancada com degrau nas duas pontas", "degrau-duplo", { length: 240, depth: 60, sink: "embutir", sinkCount: 2, faucetHoles: 2, returnLength: 45, height: 20, skirt: 0 }, { base: "suspenso", mirror: "corrido" }],
  ["lavatorio-oval-apoio", "lavatorios", "Lavatório com cuba oval de sobrepor", "reta", { length: 80, depth: 50, sink: "apoio", sinkShape: "oval", skirt: 0 }, { base: "gabinete" }],
  ["lavatorio-especial-l", "lavatorios-especiais", "Lavatório em L", "L", { length: 140, depth: 30, returnLength: 80, sink: "embutir", sinkShape: "retangular", skirt: 0 }, { base: "suspenso" }],
  ["lavatorio-maquiagem", "lavatorios-especiais", "Lavatório longo com espaço para maquiagem", "reta", { length: 180, depth: 50, sink: "apoio", sinkShape: "retangular", skirt: 0 }, { base: "suspenso", sinkPosition: "direita" }],
  ["lavatorio-piano-duplo", "lavatorios-especiais", "Lavatório solto com pé de piano nas duas pontas", "piano-duplo", { length: 120, depth: 50, sink: "apoio", sinkShape: "retangular", height: 80, skirt: 0 }, { base: "nenhum" }],
  ["lavatorio-cascata", "lavatorios-especiais", "Lavatório com cascata do lado da porta", "cascata", { length: 100, depth: 50, sink: "apoio", sinkShape: "retangular", height: 80, skirt: 0 }, { base: "nenhum" }],
  ["lavatorio-torneira-parede", "lavatorios-especiais", "Lavatório com cuba quadrada de apoio e torneira de parede", "reta", { length: 80, depth: 50, sink: "apoio", sinkShape: "retangular", faucetHoles: 0, skirt: 0 }, { base: "gabinete", wallFaucet: true }],
  ["lavatorio-raso-35", "lavatorios-especiais", "Lavatório raso de 35 cm para lavabo", "reta", { length: 70, depth: 35, sink: "apoio", sinkShape: "retangular", skirt: 0 }, { base: "suspenso" }],
  ["lavatorio-acessivel-nbr", "lavatorios-especiais", "Lavatório acessível (NBR 9050)", "reta", { length: 80, depth: 55, sink: "embutir", sinkShape: "oval", skirt: 0 }, { base: "suspenso", accessible: true }],
  ["lavatorio-cuba-organica", "lavatorios-especiais", "Lavatório com cuba orgânica (canoa) de apoio", "reta", { length: 100, depth: 50, sink: "apoio", sinkShape: "organica", skirt: 0 }, { base: "suspenso" }],
  ["lavatorio-cantos-arredondados", "lavatorios-especiais", "Lavatório solto com cantos arredondados", "cantos-redondos", { length: 100, depth: 50, sink: "apoio", sinkShape: "retangular", skirt: 0 }, { base: "nenhum" }],
  ["lavatorio-mao-francesa", "lavatorios-especiais", "Lavatório suspenso com mão-francesa", "reta", { length: 100, depth: 50, sink: "embutir", sinkShape: "retangular", skirt: 0 }, { base: "mao-francesa" }],
  ["lavatorio-porta-toalha", "lavatorios-especiais", "Lavatório com porta-toalha na saia", "reta", { length: 100, depth: 50, sink: "apoio", sinkShape: "oval", skirt: 20, miter45: true }, { base: "suspenso", towel: true }],
];
QUOTE_MODELS.push(...bathroomModels.map(([id, category, name, shape, defaults, bathroom]) => ({ id, category, name, shape, defaults: { ...base, ...defaults }, bathroom })));

const dry: QuoteParams = { ...base, sink: "none", faucetHoles: 0, backsplash: 0, skirt: 0 };
const moreModels: Array<[string, QuoteModel["category"], string, ModelShape, Partial<QuoteParams>]> = [
  ["passa-prato-reto", "passa-pratos", "Passa-prato reto", "reta", { length: 150, depth: 35 }],
  ["passa-prato-saia", "passa-pratos", "Passa-prato com saia", "reta", { length: 150, depth: 40, skirt: 10, miter45: true }],
  ["balcao-mureta", "balcoes", "Balcão reto sobre mureta", "reta", { length: 200, depth: 45 }],
  ["balcao-mureta-l", "balcoes", "Balcão sobre mureta em L", "L", { length: 200, depth: 45, returnLength: 140, skirt: 10 }],
  ["lavatorio-caixa", "lavatorios-caixa", "Lavatório caixa", "caixa", { length: 90, depth: 50, sink: "esculpida", faucetHoles: 1, skirt: 20, miter45: true }],
  ["lavatorio-torre", "lavatorios-caixa", "Lavatório de torre", "torre", { length: 60, depth: 45, height: 85, sink: "esculpida", faucetHoles: 1, skirt: 20, miter45: true }],
  ["soleira-reta", "soleiras", "Soleira reta", "reta", { length: 90, depth: 15 }],
  ["soleira-larga", "soleiras", "Soleira larga", "reta", { length: 120, depth: 25 }],
  ["peitoril-reto", "peitoris", "Peitoril reto", "reta", { length: 120, depth: 20 }],
  ["peitoril-saia", "peitoris", "Peitoril com saia", "reta", { length: 150, depth: 25, skirt: 5 }],
  ["rodape-reto", "rodapes", "Rodapé reto", "vertical", { length: 100, depth: 10 }],
  ["rodape-alto", "rodapes", "Rodapé alto", "vertical", { length: 100, depth: 20 }],
  ["nicho-reto", "nichos", "Nicho retangular", "nicho", { length: 60, depth: 12, height: 30, miter45: true }],
  ["nicho-prateleira", "nichos", "Nicho com prateleira", "nicho", { length: 60, depth: 12, height: 60, shelf: true, miter45: true }],
  ["lavanderia-tanque", "lavanderia", "Lavanderia com tanque", "reta", { length: 120, depth: 60, backsplash: 15, skirt: 5, sink: "sobrepor", faucetHoles: 1 }],
  ["lavanderia-esculpida", "lavanderia", "Lavanderia com cuba esculpida", "reta", { length: 150, depth: 65, backsplash: 15, skirt: 20, sink: "esculpida", faucetHoles: 1, miter45: true }],
  ["filete-reto", "filetes", "Filete reto", "vertical", { length: 100, depth: 4 }],
  ["baguete-reta", "filetes", "Baguete reta", "reta", { length: 100, depth: 5, thickness: 3 }],
  ["ilha-laterais", "ilhas", "Ilha com laterais em pedra", "mesa", { length: 220, depth: 90, height: 90, miter45: true }],
  ["peninsula-l", "ilhas", "Península em L", "L", { length: 220, depth: 80, returnLength: 160, skirt: 10, miter45: true }],
  ["cuba-retangular", "cubas", "Cuba esculpida retangular", "caixa", { length: 60, depth: 45, sink: "esculpida", skirt: 18, miter45: true }],
  ["cuba-larga", "cubas", "Cuba esculpida larga", "caixa", { length: 80, depth: 45, sink: "esculpida", skirt: 20, miter45: true }],
  ["escada-espelhos", "escadas", "Escada com espelhos", "escada", { length: 100, depth: 30, height: 17, steps: 4 }],
  ["escada-pisos", "escadas", "Escada somente pisos", "escada", { length: 100, depth: 30, height: 17, steps: 4, risers: false }],
  ["churrasqueira-revestida", "churrasqueira", "Revestimento de churrasqueira", "churrasqueira", { length: 90, depth: 40, height: 100, miter45: true }],
  ["forno-moldura", "churrasqueira", "Moldura de forno", "churrasqueira", { length: 80, depth: 15, height: 60, miter45: true }],
  ["mesa-retangular", "mesas", "Tampo retangular", "reta", { length: 160, depth: 90 }],
  ["mesa-redonda", "mesas", "Tampo redondo ou oval", "redonda", { length: 120, depth: 120 }],
  ["pingadeira-reta", "pingadeiras", "Pingadeira com saia", "reta", { length: 150, depth: 25, skirt: 4 }],
  ["capa-muro", "pingadeiras", "Capa de muro reta", "reta", { length: 150, depth: 30 }],
];
QUOTE_MODELS.push(...moreModels.map(([id, category, name, shape, defaults]) => ({ id, category, name, shape, defaults: { ...dry, ...defaults } })));

const counterModels: Array<[string, string, ModelShape, Partial<QuoteParams>, NonNullable<QuoteModel["counter"]>]> = [
  ["balcao-l-slim", "Balcão em L sobre mureta (slim)", "L", { length: 200, depth: 45, returnLength: 100 }, {}],
  ["balcao-l-45-pe", "Balcão em L 45° com pé lateral", "L", { length: 220, depth: 50, returnLength: 110, miter45: true }, { supports: "right", corner45: true }],
  ["balcao-l-pe-slim", "Balcão em L com pé lateral (slim)", "L", { length: 220, depth: 45, returnLength: 110 }, { supports: "right" }],
  ["balcao-l-cuba", "Balcão em L com cuba (nível da pia)", "L", { length: 220, depth: 60, returnLength: 120, sink: "sobrepor", faucetHoles: 1, height: 85 }, {}],
  ["balcao-l-cooktop", "Balcão em L com cooktop (nível da pia)", "L", { length: 200, depth: 60, returnLength: 120, height: 85 }, { cooktop: true }],
  ["balcao-l-cuba-cooktop", "Balcão em L com cuba e cooktop", "L", { length: 240, depth: 62, returnLength: 130, sink: "sobrepor", faucetHoles: 1, height: 85 }, { cooktop: true }],
  ["balcao-l-canto-45", "Balcão em L com canto a 45°", "L", { length: 200, depth: 45, returnLength: 100 }, { corner45: true }],
  ["balcao-l-pontas-livres", "Balcão em L com as duas pontas livres", "L", { length: 180, depth: 45, returnLength: 100 }, {}],
  ["balcao-u-mureta", "Balcão em U sobre mureta", "U", { length: 260, depth: 45, returnLength: 100, leftReturnLength: 100, rightReturnLength: 100 }, {}],
  ["balcao-u-45-pes", "Balcão em U 45° com dois pés laterais", "U", { length: 280, depth: 50, returnLength: 110, leftReturnLength: 110, rightReturnLength: 110, miter45: true }, { supports: "both", corner45: true }],
  ["balcao-u-cuba-cooktop", "Balcão em U com cuba e cooktop", "U", { length: 260, depth: 62, returnLength: 130, leftReturnLength: 130, rightReturnLength: 130, sink: "sobrepor", faucetHoles: 1, height: 85 }, { cooktop: true }],
  ["balcao-reto-pe", "Balcão reto sobre mureta com pé lateral", "reta", { length: 220, depth: 50 }, { supports: "right" }],
  ["balcao-cozinha-l-niveis", "Cozinha em L com balcão alto na mureta (2 níveis)", "L", { length: 240, depth: 100, returnLength: 160, sink: "sobrepor", faucetHoles: 1, height: 85, backsplash: 20 }, { twoLevels: true }],
  ["balcao-pia-reta-niveis", "Pia reta com balcão alto na mureta (2 níveis)", "reta", { length: 200, depth: 60, sink: "sobrepor", faucetHoles: 1, height: 85, backsplash: 20 }, { twoLevels: true }],
  ["balcao-l-revestido", "Balcão em L com mureta revestida em pedra", "L", { length: 220, depth: 45, returnLength: 110 }, { cladding: "front" }],
  ["balcao-reto-cuba-cooktop", "Balcão reto com cuba e cooktop na mureta", "reta", { length: 220, depth: 62, sink: "sobrepor", faucetHoles: 1, height: 85 }, { cooktop: true, estimatedMeasures: true }],
  ["balcao-l-mureta-pe", "Balcão em L sobre mureta (com pé lateral)", "L", { length: 220, depth: 50, returnLength: 110 }, { supports: "right", estimatedMeasures: true }],
  ["balcao-u-revestido", "Balcão em U com mureta revestida dos dois lados", "U", { length: 260, depth: 50, returnLength: 110, leftReturnLength: 110, rightReturnLength: 110 }, { cladding: "both", estimatedMeasures: true }],
  ["balcao-l-passagem", "Balcão em L com vão de passagem", "L", { length: 220, depth: 45, returnLength: 110 }, { passage: true, supports: "right", estimatedMeasures: true }],
  ["balcao-reto-solto-pes", "Balcão reto solto com dois pés", "reta", { length: 220, depth: 50 }, { supports: "both", freestanding: true, estimatedMeasures: true }],
];
QUOTE_MODELS.push(...counterModels.map(([id, name, shape, defaults, counter]) => ({
  id, category: "balcoes" as const, name, shape, defaults: { ...dry, height: 100, ...defaults }, counter,
})));

export function canHaveSink(model: QuoteModel) {
  return ["bancadas", "balcoes", "lavatorios", "lavatorios-canto", "bancadas-coletivas", "lavatorios-especiais", "lavatorios-caixa", "lavanderia", "ilhas"].includes(model.category) && !isAssemblyShape(model.shape);
}

export type ExtraPrice = { code: string; name: string; unit: string; price: number };
export type BreakdownLine = {
  label: string;
  qty: number;
  unit: string;
  unitPrice: number;
  total: number;
};

/** Rename legacy generic labels without recalculating saved prices or quantities. */
export function quotePieceNames(model: QuoteModel, lines: BreakdownLine[]): BreakdownLine[] {
  return lines.map((line) => line.label === "Tampo" || line.label === "Faixa vertical"
    ? { ...line, label: model.name }
    : line);
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Front edge length (cm) where skirt / 45° run. */
export function frontLength(shape: ModelShape, p: QuoteParams): number {
  if (["U", "ponta-chanfrada", "ponta-redonda", "cantos-redondos", "degrau", "degrau-duplo", "acoplada"].includes(shape)) return edgeRuns(shape, p).front.reduce((sum, edge) => sum + edgeLength(edge), 0);
  if (shape === "L") return p.length + Math.max(0, p.returnLength - p.depth);
  if (shape === "canto-reto") return Math.hypot(p.length, p.depth);
  if (shape === "canto-redondo") {
    const a = p.length,
      b = p.depth;
    const h = ((a - b) / (a + b)) ** 2;
    return (Math.PI / 4) * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  }
  if (shape === "redonda") {
    const a = p.length / 2, b = p.depth / 2;
    const h = ((a - b) / (a + b)) ** 2;
    return Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h)));
  }
  return p.length;
}
/** Back (wall) length (cm) where the frontão runs. */
export function backLength(shape: ModelShape, p: QuoteParams): number {
  if (["U", "degrau", "degrau-duplo", "acoplada", "ponta-redonda"].includes(shape)) return edgeRuns(shape, p).back.reduce((sum, edge) => sum + edgeLength(edge), 0);
  if (shape === "redonda") return 0;
  if (shape === "L") return p.length + Math.max(p.depth, p.returnLength);
  if (shape === "canto-reto" || shape === "canto-redondo") return p.length + p.depth;
  return p.length;
}
export function topArea(shape: ModelShape, p: QuoteParams): number {
  if (["U", "ponta-chanfrada", "ponta-redonda", "cantos-redondos", "degrau", "degrau-duplo", "acoplada"].includes(shape)) return outlineArea(topOutline(shape, p)) / 10000;
  if (shape === "L")
    return (p.length * p.depth + Math.max(0, p.returnLength - p.depth) * p.depth) / 10000;
  if (shape === "canto-reto") return (p.length * p.depth) / 2 / 10000;
  if (shape === "canto-redondo") return ((Math.PI / 4) * p.length * p.depth) / 10000;
  if (shape === "redonda") return Math.PI * p.length * p.depth / 4 / 10000;
  return (p.length * p.depth) / 10000;
}

export function priceQuote(
  model: QuoteModel,
  p: QuoteParams,
  pricePerM2: number,
  extras: ExtraPrice[],
) {
  const assembly = isAssemblyShape(model.shape);
  const pieces = stonePieces(model.shape, p, model);
  const runs = edgeRuns(model.shape, p, model);
  const frontCm = model.counter ? runs.front.reduce((sum, edge) => sum + edgeLength(edge), 0) : frontLength(model.shape, p);
  const top = assembly ? 0 : model.counter ? outlineArea(topOutline(model.shape, p, model)) / 10000 : topArea(model.shape, p);
  const back = !assembly && p.backsplash > 0 ? ((model.counter ? runs.back.reduce((sum, edge) => sum + edgeLength(edge), 0) : backLength(model.shape, p)) * p.backsplash) / 10000 : 0;
  const skirt = !assembly && p.skirt > 0 ? (frontCm * p.skirt) / 10000 : 0;
  const sideSkirt = !assembly && p.sideSkirt > 0 ? (sideSkirtLength(model.shape, p) * p.sideSkirt) / 10000 : 0;
  const area = r2(top + back + skirt + sideSkirt + pieces.reduce((sum, piece) => sum + piece.areaM2, 0));
  const lines: BreakdownLine[] = [];
  const stone = (label: string, m2: number) =>
    m2 > 0 &&
    lines.push({
      label,
      qty: r2(m2),
      unit: "m²",
      unitPrice: pricePerM2,
      total: r2(m2 * pricePerM2),
    });
  stone(model.name, top);
  stone("Frontão", back);
  stone("Saia", skirt);
  stone("Saia lateral", sideSkirt);
  pieces.forEach((piece) => stone(piece.label === "Tampo" || piece.label === "Faixa vertical" ? model.name : piece.label, piece.areaM2));
  const find = (code: string) => extras.find((e) => e.code === code);
  const add = (code: string, qty: number) => {
    const e = find(code);
    if (qty <= 0) return;
    if (!e) {
      if (model.bathroom || model.counter) {
        const label = code === "recorte_cuba" ? "Recorte de cuba" : code === "cuba_esculpida" ? "Cuba esculpida" : code === "furo_torneira" ? "Furo de torneira" : "Acabamento 45°";
        lines.push({ label, qty: r2(qty), unit: code === "acabamento_45" ? "ml" : "un", unitPrice: 0, total: 0 });
      }
      return;
    }
    lines.push({
      label: e.name,
      qty: r2(qty),
      unit: e.unit,
      unitPrice: e.price,
      total: r2(qty * e.price),
    });
  };
  const kitchenExtra = kitchenOperation(model);
  if (kitchenExtra) {
    const rate = find(kitchenExtra.code);
    lines.push({ label: rate?.name ?? kitchenExtra.name, qty: 1, unit: "un", unitPrice: rate?.price ?? 0, total: rate?.price ?? 0 });
  }
  if (!assembly) {
    const sinkCount = p.sink === "corrida" ? 1 : Math.max(1, Math.min(6, Math.floor(p.sinkCount ?? 1)));
    if (p.sink === "esculpida" || p.sink === "corrida") add("cuba_esculpida", sinkCount);
    if (["sobrepor", "embutir", "semi-encaixe"].includes(p.sink)) add("recorte_cuba", sinkCount);
    add("furo_torneira", p.faucetHoles);
  }
  if (p.miter45) {
    const edges = assembly ? assemblyMiterLength(model.shape, p) : (p.skirt > 0 ? frontCm / 100 : 0) + (p.sideSkirt > 0 ? sideSkirtLength(model.shape, p) / 100 : 0) + (model.counter ? pieces.filter((piece) => piece.id.startsWith("counter-leg")).reduce((sum, piece) => sum + Math.max(piece.size[0], piece.size[2]) / 100, 0) : model.shape === "caixa" || model.shape === "torre" || model.shape === "gabinete" ? 2 * p.depth / 100 : model.shape === "piano-duplo" ? 2 * p.depth / 100 : model.shape === "piano" || model.shape === "cascata" ? p.depth / 100 : model.shape === "acoplada" ? p.depth * 0.6 / 100 : 0);
    add("acabamento_45", edges);
  }
  const total = r2(lines.reduce((s, l) => s + l.total, 0));
  return { area, lines, total };
}
