import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { dimensionText, quoteDimensions, type DimensionPoint, type QuoteDimension } from "@/lib/quote-dimensions";
import type { ModelShape, QuoteParams, QuoteModel } from "@/lib/quote-pricing";

function colors() {
  const css = getComputedStyle(document.documentElement);
  return {
    label: css.getPropertyValue("--scene-dimension-label").trim(),
    text: css.getPropertyValue("--scene-dimension-text").trim(),
    line: css.getPropertyValue("--scene-dimension-line").trim(),
  };
}

type LabelEntry = { sprite: THREE.Sprite; anchor: THREE.Vector3; aspect: number; leader: THREE.BufferGeometry };
type LabelRegistry = RefObject<Map<string, LabelEntry>>;

/** Canvas sprites, rather than DOM labels, keep dimensions in PNG/WhatsApp exports. */
function DimensionLabel({ id, text, position, registry }: { id: string; text: string; position: DimensionPoint; registry: LabelRegistry }) {
  const sprite = useRef<THREE.Sprite>(null);
  const leader = useMemo(() => new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), []);
  const palette = useMemo(colors, []);
  const leaderObject = useMemo(() => new THREE.Line(leader, new THREE.LineBasicMaterial({ color: palette.line, depthTest: false, transparent: true, opacity: 0.7 })), [leader, palette]);
  const data = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.font = "700 32px Manrope, sans-serif";
    canvas.width = Math.ceil(ctx.measureText(text).width) + 28;
    canvas.height = 52;
    const palette = colors();
    ctx.fillStyle = palette.label;
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, 7);
    ctx.fill();
    ctx.font = "700 32px Manrope, sans-serif";
    ctx.fillStyle = palette.text;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { texture, aspect: canvas.width / canvas.height };
  }, [text]);
  useEffect(() => () => data?.texture.dispose(), [data]);
  useEffect(() => () => { leader.dispose(); leaderObject.material.dispose(); }, [leader, leaderObject]);
  useEffect(() => {
    if (!sprite.current || !data) return;
    const entries = registry.current;
    entries.set(id, { sprite: sprite.current, anchor: new THREE.Vector3(...position), aspect: data.aspect, leader });
    return () => { entries.delete(id); };
  }, [id, data, position, registry, leader]);
  if (!data) return null;
  return <>
    <primitive object={leaderObject} renderOrder={19} />
    <sprite ref={sprite} position={position} scale={[0.16 * data.aspect, 0.16, 1]} renderOrder={20}>
    <spriteMaterial map={data.texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
  </sprite></>;
}

function Dimension({ dimension, registry }: { dimension: QuoteDimension; registry: LabelRegistry }) {
  const { start, end, offset } = dimension;
  const a: DimensionPoint = [start[0] + offset[0], start[1] + offset[1], start[2] + offset[2]];
  const b: DimensionPoint = [end[0] + offset[0], end[1] + offset[1], end[2] + offset[2]];
  const center: DimensionPoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const palette = useMemo(colors, []);
  const tick = new THREE.Vector3(...offset).normalize().multiplyScalar(0.035);
  return <group>
    {[[start, a], [a, b], [end, b]].map((points, i) => <Line key={i} points={points} color={palette.line} lineWidth={1} transparent opacity={0.85} />)}
    {[a, b].map((point, i) => <Line key={`tick-${i}`} points={[
      [point[0] - tick.x, point[1] - tick.y, point[2] - tick.z],
      [point[0] + tick.x, point[1] + tick.y, point[2] + tick.z],
    ]} color={palette.line} lineWidth={1.5} />)}
    <DimensionLabel id={dimension.id} registry={registry} text={`${dimension.id === "return-total" ? "total " : dimension.id === "return-left" ? "E " : dimension.id === "return-right" ? "D " : ""}${dimensionText(dimension.cm)}`} position={center} />
  </group>;
}

export function QuoteAnnotations({ shape, params, model }: { shape: ModelShape; params: QuoteParams; model?: QuoteModel }) {
  const dimensions = useMemo(() => quoteDimensions(shape, params, model), [shape, params, model]);
  const registry = useRef(new Map<string, LabelEntry>());
  const { camera, size } = useThree();
  // Resolve projected label collisions after every orbit/zoom, including narrow screens.
  useFrame(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const labels = Array.from(registry.current.values()).flatMap((entry) => {
      const parent = entry.sprite.parent;
      if (!parent) return [];
      parent.updateWorldMatrix(true, false);
      const world = parent.localToWorld(entry.anchor.clone());
      const projected = world.clone().project(camera);
      const depth = -world.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const height = 2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 23 / size.height;
      entry.sprite.scale.set(height * entry.aspect, height, 1);
      return [{ entry, parent, projected, x: (projected.x + 1) / 2 * size.width,
        y: (1 - projected.y) / 2 * size.height, width: entry.aspect * 23 }];
    }).sort((a, b) => a.y - b.y);
    const placed: { x: number; y: number; width: number }[] = [];
    for (const label of labels) {
      label.x = THREE.MathUtils.clamp(label.x, label.width / 2 + 8, size.width - label.width / 2 - 8);
      label.y = Math.max(20, label.y);
      for (const previous of placed) {
        if (Math.abs(label.x - previous.x) < (label.width + previous.width) / 2 + 7 && Math.abs(label.y - previous.y) < 29)
          label.y = previous.y + 29;
      }
      placed.push(label);
      const local = label.parent.worldToLocal(new THREE.Vector3(label.x / size.width * 2 - 1, 1 - label.y / size.height * 2, label.projected.z).unproject(camera));
      label.entry.sprite.position.copy(local);
      const positions = label.entry.leader.getAttribute("position");
      positions.setXYZ(0, label.entry.anchor.x, label.entry.anchor.y, label.entry.anchor.z);
      positions.setXYZ(1, local.x, local.y, local.z);
      positions.needsUpdate = true;
      label.entry.leader.computeBoundingSphere();
    }
  });
  return <group>{dimensions.map((dimension) => <Dimension key={dimension.id} dimension={dimension} registry={registry} />)}</group>;
}

export function QuoteFaucet({ position, vessel, metal }: { position: DimensionPoint; vessel: boolean; metal: string }) {
  const height = vessel ? 0.34 : 0.26;
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.035, 0),
      new THREE.Vector3(0, height - 0.09, 0),
      new THREE.Vector3(0, height, 0.045),
      new THREE.Vector3(0, height - 0.005, 0.11),
      new THREE.Vector3(0, height - 0.055, 0.13),
    ]);
    return new THREE.TubeGeometry(curve, 40, 0.011, 12, false);
  }, [height]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group position={position}>
    <mesh castShadow><cylinderGeometry args={[0.025, 0.028, 0.012, 24]} /><meshStandardMaterial color={metal} metalness={0.95} roughness={0.16} /></mesh>
    <mesh position={[0, 0.025, 0]} castShadow><cylinderGeometry args={[0.019, 0.022, 0.045, 24]} /><meshStandardMaterial color={metal} metalness={0.95} roughness={0.16} /></mesh>
    <mesh geometry={geometry} castShadow><meshStandardMaterial color={metal} metalness={0.95} roughness={0.16} /></mesh>
    <mesh position={[0.031, 0.045, 0]} rotation={[0, 0, -Math.PI / 3]} castShadow><cylinderGeometry args={[0.005, 0.005, 0.065, 12]} /><meshStandardMaterial color={metal} metalness={0.95} roughness={0.16} /></mesh>
  </group>;
}