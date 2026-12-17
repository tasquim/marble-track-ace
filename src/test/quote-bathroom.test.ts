import { describe, expect, it } from "vitest";
import { QUOTE_MODELS, priceQuote, topArea } from "@/lib/quote-pricing";
import { stonePieces, outlineArea, topOutline } from "@/lib/quote-pieces";
import { sinkLayouts, basinContour } from "@/lib/quote-dimensions";
import { bathroomEnvironment } from "@/lib/quote-bathroom";
import { parseSharedProject, canApproveProject } from "@/lib/shared-quote";
const model = (id: string) => { const m = QUOTE_MODELS.find((m) => m.id === id); if (!m) throw new Error(id); return m; };
describe("bathroom reference library", () => {
 it("covers 31 references while retaining legacy model IDs", () => {
  expect(QUOTE_MODELS.filter((m) => m.bathroom)).toHaveLength(31);
  expect(new Set(QUOTE_MODELS.map((m) => m.id)).size).toBe(QUOTE_MODELS.length);
  expect(model("lavatorio-esculpido").defaults.sink).toBe("esculpida");
 });
 it("prices two basin cuts individually and separates their positions", () => {
  const m=model("lavatorio-duplo");
  const result=priceQuote(m,m.defaults,500,[{code:"recorte_cuba",name:"Recorte",price:100,unit:"un"},{code:"furo_torneira",name:"Furo",price:30,unit:"un"}]);
  expect(result.lines.find((l)=>l.label==="Recorte")).toMatchObject({qty:2,total:200});
  expect(result.lines.find((l)=>l.label==="Furo")).toMatchObject({qty:2,total:60});
  const sinks=sinkLayouts(m,m.defaults); expect(sinks).toHaveLength(2);
  expect(sinks[0]!.cx+sinks[0]!.w/2).toBeLessThan(sinks[1]!.cx-sinks[1]!.w/2);
 });
 it("bills one continuous carved basin and four tap holes",()=>{
  const m=model("coletiva-cuba-corrida");
  const result=priceQuote(m,m.defaults,500,[{code:"cuba_esculpida",name:"Cuba",price:800,unit:"un"},{code:"furo_torneira",name:"Furo",price:30,unit:"un"}]);
  expect(sinkLayouts(m,m.defaults)).toHaveLength(1);
  expect(result.lines.find((l)=>l.label==="Cuba")).toMatchObject({qty:1,total:800});
  expect(result.lines.find((l)=>l.label==="Furo")?.qty).toBe(4);
 });
 it("adds a complete stone shelf and both piano supports",()=>{
  const shelf=model("lavatorio-prateleira"); expect(stonePieces(shelf.shape,shelf.defaults)[0]?.areaM2).toBe(0.5);
  const piano=model("lavatorio-piano-duplo"); expect(stonePieces(piano.shape,piano.defaults)).toHaveLength(2);
  expect(stonePieces(piano.shape,piano.defaults).reduce((s,p)=>s+p.areaM2,0)).toBeCloseTo(0.78);
 });
 it.each(["coletiva-degrau-infantil","coletiva-degrau-pontas"])("splits %s into nonoverlapping upper and lower pieces without duplicate area",id=>{
  const m=model(id),p=m.defaults;
  expect(topArea(m.shape,p)).toBeCloseTo(outlineArea(topOutline(m.shape,p))/10000);
  expect(topArea(m.shape,p)+stonePieces(m.shape,p).reduce((s,p)=>s+p.areaM2,0)).toBeCloseTo(p.length*p.depth/10000);
 });
 it("keeps every cabinet out of all basin openings",()=>{
  for(const m of QUOTE_MODELS.filter(m=>m.bathroom?.base==="gabinete" && m.defaults.sink!=="apoio")) {
   for(const sink of sinkLayouts(m,m.defaults)) {
    const overlapping=bathroomEnvironment(m,m.defaults).filter(box=>{
     const [w,h,d]=box.size,[x,y,z]=box.center;
     return x-w/2<(sink.cx+sink.w/2)*100 && x+w/2>(sink.cx-sink.w/2)*100 && z-d/2<(sink.cy+sink.h/2)*100 && z+d/2>(sink.cy-sink.h/2)*100 && y-h/2<0 && y+h/2>-17;
    }); expect(overlapping,m.name).toEqual([]);
   }
  }
 });
 it("keeps missing basin-cut prices pending and unapprovable",()=>{
  const m=model("lavatorio-duplo"),r=priceQuote(m,m.defaults,500,[]);
  expect(r.lines.find(l=>l.label==="Recorte de cuba")).toMatchObject({qty:2,unitPrice:0});
  const parsed=parseSharedProject({clientName:"Teste",modelId:m.id,params:m.defaults,area:r.area,total:r.total,lines:r.lines,materialName:"Pedra",stoneReference:null,width:300,height:200,finish:"polido"});
  expect(parsed?.params.sinkCount).toBe(2); expect(parsed&&canApproveProject(parsed)).toBe(false);
 });
 it("uses different outlines for rectangular and organic support basins",()=>{
  const m=model("lavatorio-cuba-organica"),sink=sinkLayouts(m,m.defaults)[0]!;
  expect(basinContour(sink,m.defaults)).not.toEqual(basinContour(sink,{...m.defaults,sinkShape:"retangular"}));
 });
});
