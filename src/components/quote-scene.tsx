import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bounds, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { QuoteModel, QuoteParams } from "@/lib/quote-pricing";
import { SURFACE_FINISHES, stoneScale } from "@/lib/stone-library";
import { sinkLayouts, basinContour, type SinkLayout } from "@/lib/quote-dimensions";
import { QuoteAnnotations, QuoteFaucet } from "@/components/quote-annotations";
import { isAssemblyShape, sideSkirtSegments, stonePieces, topOutline, edgeRuns, kitchenFittings } from "@/lib/quote-pieces";
import { kitchenEnvironment } from "@/lib/quote-kitchen";
import { bathroomEnvironment } from "@/lib/quote-bathroom";

function sceneColors() {
  const css = getComputedStyle(document.documentElement);
  return {
    background: css.getPropertyValue("--scene-background").trim(),
    surface: css.getPropertyValue("--scene-surface").trim(),
    metal: css.getPropertyValue("--scene-metal").trim(),
    stainless: css.getPropertyValue("--scene-stainless").trim(),
    ceramic: css.getPropertyValue("--scene-ceramic").trim(),
  };
}

/** Project photograph in physical world units, including rotated skirts and basin walls. */
function StoneMaterial({ map, width, height, finish, origin }: {
  map: THREE.Texture | null; width: number; height: number; finish: string;
  origin: [number, number, number];
}) {
  const material = useMemo(() => {
    const scale = stoneScale(width, height);
    const roughness = SURFACE_FINISHES.find((f) => f.id === finish)?.roughness ?? 0.18;
    const m = new THREE.MeshPhysicalMaterial({ map, roughness, metalness: 0,
      clearcoat: finish === "polido" ? 0.25 : 0, clearcoatRoughness: roughness });
    if (!map) m.color.set(sceneColors().surface);
    m.onBeforeCompile = (shader) => {
      shader.uniforms['stoneSize'] = { value: new THREE.Vector2(scale.width, scale.height) };
      shader.uniforms['stoneOrigin'] = { value: new THREE.Vector3(...origin) };
      shader.vertexShader = `varying vec3 vStonePosition; varying vec3 vStoneNormal;\n${shader.vertexShader}`;
      shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vStonePosition = (modelMatrix * vec4(position, 1.0)).xyz;
        vStoneNormal = normalize(mat3(modelMatrix) * normal);`);
      shader.fragmentShader = `uniform vec2 stoneSize; uniform vec3 stoneOrigin; varying vec3 vStonePosition; varying vec3 vStoneNormal;\n${shader.fragmentShader}`;
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
        #ifdef USE_MAP
          vec3 n = abs(normalize(vStoneNormal));
          vec3 stonePosition = vStonePosition + stoneOrigin;
          vec2 coords = n.y >= n.x && n.y >= n.z ? stonePosition.xz :
            (n.z >= n.x ? vec2(stonePosition.x, stonePosition.z - stonePosition.y) : vec2(stonePosition.x - stonePosition.y, stonePosition.z));
          diffuseColor *= texture2D(map, coords / stoneSize);
        #endif`);
    };
    m.customProgramCacheKey = () => 'stone-photo-projection-v2';
    return m;
  }, [map, width, height, finish, origin]);
  useEffect(() => () => material.dispose(), [material]);
  return <primitive object={material} attach="material" />;
}

function outline(model: QuoteModel, p: QuoteParams) {
  return topOutline(model.shape, p, model).map(([x, z]) => new THREE.Vector2(x / 100, z / 100));
}
function roundedRect(w: number, h: number, cx: number, cy: number) {
  const path = new THREE.Path();
  const r = Math.min(w, h) * 0.14;
  const x = cx - w / 2,
    y = cy - h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

function Vessel({ sink, params, color }: { sink: SinkLayout; params: QuoteParams; color: string }) {
  const geometry = useMemo(() => {
    const local = { ...sink, cx: 0, cy: 0 };
    const outer = basinContour(local, params).map(([x, z]) => new THREE.Vector2(x, z));
    const shape = new THREE.Shape(outer);
    const bottom = new THREE.ShapeGeometry(new THREE.Shape(outer));
    bottom.rotateX(-Math.PI / 2);
    shape.holes.push(new THREE.Path(outer.map((point) => point.clone().multiplyScalar(0.88)).reverse()));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return { wall: geo, bottom };
  }, [sink, params]);
  useEffect(() => () => { geometry.wall.dispose(); geometry.bottom.dispose(); }, [geometry]);
  return <group position={[sink.cx, 0.012, sink.cy]}>
    <mesh geometry={geometry.wall}><meshStandardMaterial color={color} roughness={0.2} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={geometry.bottom} position={[0, 0.01, 0]}><meshStandardMaterial color={color} roughness={0.2} side={THREE.DoubleSide} /></mesh>
  </group>;
}

function Project({
  model,
  params: p,
  map,
  width,
  height,
  finish,
}: {
  model: QuoteModel;
  params: QuoteParams;
  map: THREE.Texture | null;
  width: number;
  height: number;
  finish: string;
}) {
  const colors = useMemo(sceneColors, []);
  const data = useMemo(() => {
    const points = outline(model, p),
      shape = new THREE.Shape(points);
    const sinks = sinkLayouts(model, p);
    if (["sobrepor", "embutir", "semi-encaixe", "esculpida", "corrida"].includes(p.sink))
      sinks.forEach((sink) => shape.holes.push(roundedRect(sink.w, sink.h, sink.cx, sink.cy)));
    const fitting = kitchenFittings(model, p);
    if (fitting && fitting.kind !== "escorredor") shape.holes.push(roundedRect(fitting.w / 100, fitting.d / 100, fitting.x / 100, fitting.z / 100));
    const faucetPositions: [number, number, number][] = [];
    if (p.sink !== "none" && model.category !== "cubas") {
      if (model.bathroom?.wallFaucet) {
        sinks.forEach((sink) => faucetPositions.push([sink.cx, 0.16, 0.015]));
      } else if (p.sink === "corrida") {
        const sink = sinks[0]!;
        for (let i = 0; i < p.faucetHoles; i++) faucetPositions.push([sink.cx + (i - (p.faucetHoles - 1) / 2) * sink.w * 0.8 / Math.max(1, p.faucetHoles - 1), 0.006, sink.faucetZ]);
      } else if (sinks.length > 1) {
        sinks.slice(0, p.faucetHoles).forEach((sink) => faucetPositions.push([sink.cx, 0.006, sink.faucetZ]));
      } else {
        const sink = sinks[0]!;
        for (let i = 0; i < p.faucetHoles; i++) faucetPositions.push([sink.cx + (i - (p.faucetHoles - 1) / 2) * 0.09, 0.006, sink.faucetZ]);
      }
    }
    if (!model.bathroom?.wallFaucet) faucetPositions.forEach(([x, , z]) => {
      const hole = new THREE.Path();
      hole.absarc(x, z, 0.014, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    });
    const bevel = p.miter45 ? p.thickness / 1000 : 0;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: p.thickness / 100,
      bevelEnabled: p.miter45,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
      steps: 1,
      curveSegments: 20,
    });
    geo.rotateX(Math.PI / 2);
    const runs = edgeRuns(model.shape, p, model);
    const convert = (edges: typeof runs.front): [THREE.Vector2, THREE.Vector2][] => edges.map(({ start, end }) => [new THREE.Vector2(start[0] / 100, start[1] / 100), new THREE.Vector2(end[0] / 100, end[1] / 100)]);
    const front = convert(runs.front), back = convert(runs.back);
    return { geo, front, back, sinks, faucetPositions };
  }, [model, p]);
  useEffect(() => () => data.geo.dispose(), [data]);
  const origin = useMemo<[number, number, number]>(() => [p.length / 200, -0.25,
    (model.shape === "L" ? Math.max(p.depth, p.returnLength) : p.depth) / 200], [p.length, p.depth, p.returnLength, model.shape]);
  const material = <StoneMaterial map={map} width={width} height={height} finish={finish} origin={origin} />;
  const pieces = stonePieces(model.shape, p, model);
  const fitting = kitchenFittings(model, p);
  const environment = [...kitchenEnvironment(model, p), ...bathroomEnvironment(model, p)];
  const assembly = isAssemblyShape(model.shape);
  const pieceMeshes = pieces.map((piece) => <mesh key={piece.id}
    position={piece.center.map((v) => v / 100) as [number, number, number]} castShadow receiveShadow>
    <boxGeometry args={piece.size.map((v) => v / 100) as [number, number, number]} />
    {material}
  </mesh>);
  const side = (a: THREE.Vector2, b: THREE.Vector2, height: number, key: string, up: boolean) => {
    const length = a.distanceTo(b);
    const angle = -Math.atan2(b.y - a.y, b.x - a.x);
    return (
      <mesh
        key={key}
        position={[(a.x + b.x) / 2, up ? height / 2 : -height / 2, (a.y + b.y) / 2]}
        rotation={[0, angle, 0]}
        castShadow
      >
        <boxGeometry args={[length, height, p.thickness / 100]} />
        {material}
      </mesh>
    );
  };
  const corner = model.shape.startsWith("canto");
  const sinkDepth = Math.min(0.17, (p.depth / 100) * 0.28);
  const bowlMaterial =
    p.sink === "esculpida" || p.sink === "corrida" ? (
      material
    ) : (
      <meshStandardMaterial color={p.sink === "embutir" || p.sink === "semi-encaixe" ? colors.ceramic : colors.stainless} metalness={p.sink === "embutir" || p.sink === "semi-encaixe" ? 0 : 0.55} roughness={0.3} envMapIntensity={1.2} />
    );
  if (assembly) return <group position={[-p.length / 200, 0.25, -(model.shape === "escada" ? p.depth * Math.max(1, Math.min(20, Math.floor(p.steps ?? 4))) : model.shape === "vertical" ? p.thickness : p.depth) / 200]}>
    {pieceMeshes}
    <QuoteAnnotations shape={model.shape} params={p} model={model} />
  </group>;
  return (
    <group
      position={[
        -p.length / 200,
        0.25,
        -(model.shape === "L" ? Math.max(p.depth, p.returnLength) : p.depth) / 200,
      ]}
    >
      <mesh geometry={data.geo} castShadow receiveShadow>
        {material}
      </mesh>
      {pieceMeshes}
      {environment.map((box) => <mesh key={box.id} position={box.center.map((v) => v / 100) as [number, number, number]} castShadow receiveShadow>
        <boxGeometry args={box.size.map((v) => v / 100) as [number, number, number]} />
        <meshStandardMaterial color={box.finish === "handle" ? colors.metal : box.finish === "glass" ? colors.background : box.finish === "brick" || box.finish === "masonry" ? colors.surface : colors.ceramic} roughness={box.finish === "handle" ? 0.25 : 0.7} metalness={box.finish === "handle" ? 0.8 : 0} />
      </mesh>)}
      {model.kitchen?.feature === "lavadora" && <mesh position={[(p.length - Math.min(60, p.length * 0.3) / 2 - 3) / 100, -(p.height ?? 85) / 200, (p.depth - 2) / 100]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.03, 32]} /><meshStandardMaterial color={colors.metal} metalness={0.6} roughness={0.2} />
      </mesh>}
      {fitting && fitting.kind === "escorredor" && Array.from({ length: 7 }, (_, i) => <mesh key={`groove-${i}`} position={[(fitting.x - fitting.w / 2 + fitting.w * (i + 1) / 8) / 100, 0.001, fitting.z / 100]}>
        <boxGeometry args={[0.004, 0.002, fitting.d / 100]} /><meshStandardMaterial color={colors.background} roughness={0.8} />
      </mesh>)}
      {fitting && fitting.kind !== "escorredor" && <group position={[fitting.x / 100, -0.01, fitting.z / 100]}>
        <mesh><boxGeometry args={[fitting.w / 100, fitting.kind === "calha" ? 0.08 : 0.03, fitting.d / 100]} /><meshStandardMaterial color={fitting.kind === "calha" ? colors.metal : colors.background} metalness={0.7} roughness={0.25} /></mesh>
        {fitting.kind === "cooktop" && [-1, 1].flatMap((x) => [-1, 1].map((z) => <mesh key={`${x}-${z}`} position={[x * fitting.w / 450, 0.03, z * fitting.d / 450]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.055, 0.009, 8, 24]} /><meshStandardMaterial color={colors.metal} metalness={0.8} roughness={0.2} />
        </mesh>))}
      </group>}
      {p.backsplash > 0 &&
        data.back.map(([a, b], i) => side(a, b, p.backsplash / 100, `b${i}`, true))}
      {p.skirt > 0 && data.front.map(([a, b], i) => side(a, b, p.skirt / 100, `s${i}`, false))}
      {p.sideSkirt > 0 && sideSkirtSegments(model.shape, p).map((segment) => side(
        new THREE.Vector2(segment.start[0] / 100, segment.start[1] / 100),
        new THREE.Vector2(segment.end[0] / 100, segment.end[1] / 100),
        p.sideSkirt / 100,
        `side-skirt-${segment.id}`,
        false,
      ))}
      {["sobrepor", "embutir", "semi-encaixe", "esculpida", "corrida"].includes(p.sink) && data.sinks.map((sink, index) => (
        <group key={index} position={[sink.cx, 0, sink.cy]}>
          {p.sink === "sobrepor" && <>
            {[-1, 1].map((side) => <mesh key={`rim-x-${side}`} position={[side * sink.w / 2, 0.006, 0]}>
              <boxGeometry args={[0.026, 0.012, sink.h + 0.026]} />{bowlMaterial}
            </mesh>)}
            {[-1, 1].map((side) => <mesh key={`rim-z-${side}`} position={[0, 0.006, side * sink.h / 2]}>
              <boxGeometry args={[sink.w, 0.012, 0.026]} />{bowlMaterial}
            </mesh>)}
          </>}
          <mesh position={[0, -sinkDepth, 0]}>
            <boxGeometry args={[sink.w, 0.018, sink.h]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[-sink.w / 2, -sinkDepth / 2, 0]}>
            <boxGeometry args={[0.018, sinkDepth, sink.h]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[sink.w / 2, -sinkDepth / 2, 0]}>
            <boxGeometry args={[0.018, sinkDepth, sink.h]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[0, -sinkDepth / 2, -sink.h / 2]}>
            <boxGeometry args={[sink.w, sinkDepth, 0.018]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[0, -sinkDepth / 2, sink.h / 2]}>
            <boxGeometry args={[sink.w, sinkDepth, 0.018]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[0, -sinkDepth + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.022, 24]} />
            <meshStandardMaterial color={colors.metal} metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      ))}
      {p.sink === "apoio" && data.sinks.map((sink, index) => <Vessel key={index} sink={sink} params={p} color={colors.ceramic} />)}
      {data.faucetPositions.map((position, index) => <QuoteFaucet key={index}
        position={position} vessel={p.sink === "apoio"} metal={colors.metal}
      />)}
      <QuoteAnnotations shape={model.shape} params={p} model={model} />
    </group>
  );
}

function Ready({
  onCanvas,
  onReady,
}: {
  onCanvas?: (canvas: HTMLCanvasElement) => void;
  onReady: () => void;
}) {
  const { gl, invalidate } = useThree();
  const ready = useRef(false);
  useEffect(() => {
    onCanvas?.(gl.domElement);
    invalidate();
  }, [gl, invalidate, onCanvas]);
  useFrame(() => {
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
  });
  return null;
}
export default function QuoteScene({
  model,
  params,
  photoUrl,
  width,
  height,
  finish,
  onCanvas,
}: {
  model: QuoteModel;
  params: QuoteParams;
  photoUrl: string | null;
  width: number;
  height: number;
  finish: string;
  onCanvas?: (canvas: HTMLCanvasElement) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const colors = useMemo(sceneColors, []);
  const [loaded, setLoaded] = useState<{ url: string; map: THREE.Texture } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const map = loaded?.url === photoUrl ? loaded.map : null;
  useEffect(() => {
    setFailed(null);
    if (!photoUrl) return;
    let active = true;
    let texture: THREE.Texture | null = null;
    new THREE.TextureLoader().load(photoUrl, (t) => {
      if (!active) { t.dispose(); return; }
      texture = t;
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.anisotropy = 4;
      setLoaded({ url: photoUrl, map: t });
    }, undefined, () => { if (active) setFailed(photoUrl); });
    return () => { active = false; texture?.dispose(); };
  }, [photoUrl]);
  return (
    <div ref={ref} className="relative h-full min-h-72 w-full touch-none" aria-label="Projeto 3D" data-photo-ready={Boolean(photoUrl && map)}>
      {photoUrl && !map && <p role="status" className="absolute left-3 top-3 z-10 bg-background/90 px-3 py-2 text-xs text-foreground">{failed === photoUrl ? "Foto indisponível. Confira o material." : "Carregando foto da pedra..."}</p>}
      <Canvas
        fallback={
          <p className="p-6 text-center text-muted-foreground">
            A visualização 3D não está disponível neste navegador.
          </p>
        }
        shadows
        frameloop="demand"
        dpr={[1, 1.5]}
        camera={{ position: [2.8, 2.3, 3.3], fov: 38 }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
      >
        <color attach="background" args={[colors.background]} />
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[3, 5, 4]}
          intensity={1.5}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <Environment resolution={64}>
          <Lightformer
            position={[0, 4, 1]}
            intensity={1}
            scale={[8, 8, 1]}
            rotation-x={-Math.PI / 2}
          />
          <Lightformer
            position={[-4, 2, 0]}
            intensity={0.6}
            scale={[6, 4, 1]}
            rotation-y={Math.PI / 2}
          />
        </Environment>
        <Bounds fit clip observe margin={1.25}>
          <Project model={model} params={params} map={map} width={width} height={height} finish={finish} />
        </Bounds>
        <OrbitControls
          makeDefault
          minPolarAngle={0.12}
          maxPolarAngle={Math.PI * 0.72}
          enablePan={false}
        />
        {(!photoUrl || map) && <Ready key={photoUrl}
          onReady={() => ref.current?.setAttribute("data-scene-ready", "true")}
          {...(onCanvas ? { onCanvas } : {})}
        />}
      </Canvas>
    </div>
  );
}
