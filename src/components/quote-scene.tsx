import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bounds, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { QuoteModel, QuoteParams } from "@/lib/quote-pricing";

function stoneTexture(color: string, kind: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 512);
  let seed = 143;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 14000; i++) {
    ctx.globalAlpha = random() * (kind === "marmore" ? 0.13 : 0.5);
    ctx.fillStyle = random() > 0.52 ? "#f0ece5" : "#242621";
    const size = random() * (kind === "marmore" ? 1 : 3) + 0.6;
    ctx.fillRect(random() * 512, random() * 512, size, size);
  }
  if (kind === "marmore")
    for (let n = 0; n < 8; n++) {
      ctx.beginPath();
      const x = random() * 512;
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 130, 180, x + 140, 290, x - 160, 512);
      ctx.strokeStyle = "#373e42";
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 1 + random() * 3;
      ctx.stroke();
    }
  ctx.globalAlpha = 1;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  return map;
}

function outline(model: QuoteModel, p: QuoteParams) {
  const l = p.length / 100,
    d = p.depth / 100,
    r = p.returnLength / 100;
  const points: THREE.Vector2[] = [];
  if (model.shape === "canto-reto")
    points.push(new THREE.Vector2(0, 0), new THREE.Vector2(l, 0), new THREE.Vector2(0, d));
  else if (model.shape === "canto-redondo") {
    points.push(new THREE.Vector2(0, 0), new THREE.Vector2(l, 0));
    for (let i = 1; i <= 40; i++) {
      const a = ((i / 40) * Math.PI) / 2;
      points.push(new THREE.Vector2(l * Math.cos(a), d * Math.sin(a)));
    }
  } else if (model.shape === "L")
    points.push(
      ...[
        [0, 0],
        [l, 0],
        [l, d],
        [d, d],
        [d, Math.max(d, r)],
        [0, Math.max(d, r)],
      ].map(([x, y]) => new THREE.Vector2(x ?? 0, y ?? 0)),
    );
  else
    points.push(
      new THREE.Vector2(0, 0),
      new THREE.Vector2(l, 0),
      new THREE.Vector2(l, d),
      new THREE.Vector2(0, d),
    );
  return points;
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

function Project({
  model,
  params: p,
  color,
  texture,
}: {
  model: QuoteModel;
  params: QuoteParams;
  color: string;
  texture: string;
}) {
  const map = useMemo(() => stoneTexture(color, texture), [color, texture]);
  useEffect(
    () => () => {
      map?.dispose();
    },
    [map],
  );
  const data = useMemo(() => {
    const points = outline(model, p),
      shape = new THREE.Shape(points);
    const corner = model.shape.startsWith("canto");
    const cx = (p.length / 100) * (corner ? 0.28 : 0.56),
      cy = (p.depth / 100) * (corner ? 0.28 : 0.52);
    const w = Math.min(0.48, (p.length / 100) * (corner ? 0.32 : 0.48));
    const h = Math.min(0.34, (p.depth / 100) * (corner ? 0.32 : 0.57));
    if (p.sink === "sobrepor" || p.sink === "esculpida")
      shape.holes.push(roundedRect(w, h, cx, cy));
    for (let i = 0; i < p.faucetHoles; i++) {
      const hole = new THREE.Path();
      hole.absarc(
        cx + (i - (p.faucetHoles - 1) / 2) * 0.09,
        Math.max(0.04, cy - h / 2 - 0.06),
        0.014,
        0,
        Math.PI * 2,
        true,
      );
      shape.holes.push(hole);
    }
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
    const front: [THREE.Vector2, THREE.Vector2][] = [];
    if (model.shape === "reta") {
      const a = points[2],
        b = points[3];
      if (a && b) front.push([a, b]);
    } else if (model.shape === "L") {
      const a = points[2],
        b = points[3],
        c = points[4],
        d = points[5];
      if (a && b && c && d) front.push([a, b], [b, c], [c, d]);
    } else
      for (let i = 1; i < points.length - 1; i++) {
        const a = points[i],
          b = points[i + 1];
        if (a && b) front.push([a, b]);
      }
    const back: [THREE.Vector2, THREE.Vector2][] = [
      [new THREE.Vector2(0, 0), new THREE.Vector2(p.length / 100, 0)],
    ];
    if (model.shape !== "reta")
      back.push([
        new THREE.Vector2(0, 0),
        new THREE.Vector2(
          0,
          (model.shape === "L" ? Math.max(p.depth, p.returnLength) : p.depth) / 100,
        ),
      ]);
    return { geo, front, back, cx, cy, w, h };
  }, [model, p]);
  useEffect(() => () => data.geo.dispose(), [data]);
  const material = <meshStandardMaterial map={map} roughness={0.26} metalness={0.04} />;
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
    p.sink === "esculpida" ? (
      material
    ) : (
      <meshStandardMaterial color="silver" metalness={0.85} roughness={0.27} />
    );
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
      {p.backsplash > 0 &&
        data.back.map(([a, b], i) => side(a, b, p.backsplash / 100, `b${i}`, true))}
      {p.skirt > 0 && data.front.map(([a, b], i) => side(a, b, p.skirt / 100, `s${i}`, false))}
      {(p.sink === "sobrepor" || p.sink === "esculpida") && (
        <group position={[data.cx, 0, data.cy]}>
          <mesh position={[0, -sinkDepth, 0]}>
            <boxGeometry args={[data.w, 0.018, data.h]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[-data.w / 2, -sinkDepth / 2, 0]}>
            <boxGeometry args={[0.018, sinkDepth, data.h]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[data.w / 2, -sinkDepth / 2, 0]}>
            <boxGeometry args={[0.018, sinkDepth, data.h]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[0, -sinkDepth / 2, -data.h / 2]}>
            <boxGeometry args={[data.w, sinkDepth, 0.018]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[0, -sinkDepth / 2, data.h / 2]}>
            <boxGeometry args={[data.w, sinkDepth, 0.018]} />
            {bowlMaterial}
          </mesh>
          <mesh position={[0, -sinkDepth + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.022, 24]} />
            <meshStandardMaterial color="silver" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      )}
      {p.sink === "apoio" && (
        <mesh position={[data.cx, 0.02, data.cy]}>
          <latheGeometry
            args={[
              [
                new THREE.Vector2(0.025, 0),
                new THREE.Vector2(0.08, 0),
                new THREE.Vector2(corner ? 0.12 : 0.16, 0.02),
                new THREE.Vector2(corner ? 0.15 : 0.2, 0.12),
                new THREE.Vector2(corner ? 0.14 : 0.19, 0.13),
                new THREE.Vector2(corner ? 0.11 : 0.15, 0.03),
                new THREE.Vector2(0.025, 0.02),
              ],
              48,
            ]}
          />
          <meshStandardMaterial color="ivory" roughness={0.2} side={THREE.DoubleSide} />
        </mesh>
      )}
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
  color,
  texture,
  onCanvas,
}: {
  model: QuoteModel;
  params: QuoteParams;
  color: string;
  texture: string;
  onCanvas?: (canvas: HTMLCanvasElement) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className="h-full min-h-72 w-full touch-none" aria-label="Projeto 3D">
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
        <color attach="background" args={["#b5babc"]} />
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
        <Bounds fit clip observe margin={1.1}>
          <Project model={model} params={params} color={color} texture={texture} />
        </Bounds>
        <OrbitControls
          makeDefault
          minPolarAngle={0.12}
          maxPolarAngle={Math.PI * 0.72}
          enablePan={false}
        />
        <Ready
          onReady={() => ref.current?.setAttribute("data-scene-ready", "true")}
          {...(onCanvas ? { onCanvas } : {})}
        />
      </Canvas>
    </div>
  );
}
