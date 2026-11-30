import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, type ThreeEvent, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import { DoubleSide, Path, Plane, Shape, Vector3 } from "three";
import { ArrowLeft, Box, Move, Rotate3D, Search } from "lucide-react";
import { QuoteProjectLibrary } from "@/components/quote-project-library";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { QUOTE_CATEGORIES, QUOTE_MODELS, priceQuote, type QuoteModel, type QuoteParams } from "@/lib/quote-pricing";
import { Button } from "@/components/ui/button";
import { getAccessoryLayout, getCountertopOutline } from "@/lib/quote-geometry";

type MaterialChoice = { id: string; name: string; price_per_m2?: number; color?: string; texture?: string };
type Extra = { code: string; name: string; unit: string; price: number };
type CameraPreset = "frontal" | "superior" | "isometrica";

function CameraPresetController({ preset, distance }: { preset: CameraPreset; distance: number }) {
  const { camera } = useThree();

  useEffect(() => {
    camera.up.set(0, 1, 0);
    if (preset === "frontal") {
      camera.position.set(0, distance * 0.55, distance * 1.9);
    } else if (preset === "superior") {
      camera.up.set(0, 0, -1);
      camera.position.set(0, distance * 2.1, 0.001);
    } else {
      camera.position.set(distance * 1.35, distance * 1.1, distance * 1.65);
    }
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, distance, preset]);

  return null;
}


function DimensionGuide({
  start,
  end,
  label,
  labelPosition,
}: {
  start: [number, number, number];
  end: [number, number, number];
  label: string;
  labelPosition: [number, number, number];
}) {
  return (
    <group>
      <Line points={[start, end]} color="#0284c7" lineWidth={1.05} />
      <Line
        points={[
          [start[0] - 0.015, start[1], start[2]],
          [start[0] + 0.015, start[1], start[2]],
        ]}
        color="#0284c7"
        lineWidth={1.05}
      />
      <Line
        points={[
          [end[0] - 0.015, end[1], end[2]],
          [end[0] + 0.015, end[1], end[2]],
        ]}
        color="#0284c7"
        lineWidth={1.05}
      />
      <Html position={labelPosition} center distanceFactor={5} occlude={false}>
        <div className="whitespace-nowrap rounded bg-slate-950/80 px-1 py-0.5 text-[9px] font-medium text-white shadow-sm">
          {label}
        </div>
      </Html>
    </group>
  );
}

function StonePiece({ position, size, color, metalness = 0 }: { position: [number, number, number]; size: [number, number, number]; color: string; metalness?: number }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.34} metalness={metalness} />
    </mesh>
  );
}

function accessoryHole(
  width: number,
  depth: number,
  centerX: number,
  centerZ: number,
  shape: "retangular" | "oval" = "retangular",
) {
  const hole = new Path();
  if (shape === "oval") {
    hole.absellipse(centerX, centerZ, width / 2, depth / 2, 0, Math.PI * 2, true, 0);
    return hole;
  }

  const left = centerX - width / 2;
  const right = centerX + width / 2;
  const back = centerZ - depth / 2;
  const front = centerZ + depth / 2;
  const radius = Math.min(0.025, width * 0.12, depth * 0.12);
  hole.moveTo(left + radius, back);
  hole.lineTo(left, back + radius);
  hole.lineTo(left, front - radius);
  hole.quadraticCurveTo(left, front, left + radius, front);
  hole.lineTo(right - radius, front);
  hole.quadraticCurveTo(right, front, right, front - radius);
  hole.lineTo(right, back + radius);
  hole.quadraticCurveTo(right, back, right - radius, back);
  hole.lineTo(left + radius, back);
  return hole;
}


type AccessoryKind = "sink" | "cooktop";

function AccessoryDragSurface({
  centerX,
  centerZ,
  width,
  depth,
  planeY,
  groupOffsetZ,
  onMove,
  onDraggingChange,
}: {
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  planeY: number;
  groupOffsetZ: number;
  onMove: (x: number, z: number) => void;
  onDraggingChange: (dragging: boolean) => void;
}) {
  const dragging = useRef(false);
  const grabOffset = useRef({ x: 0, z: 0 });
  const [hovered, setHovered] = useState(false);
  const dragPlane = useMemo(
    () => new Plane(new Vector3(0, 1, 0), -planeY),
    [planeY],
  );

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    if (event.button !== 0) return;
    const point = event.ray.intersectPlane(dragPlane, new Vector3());
    if (!point) return;

    event.stopPropagation();
    event.target.setPointerCapture(event.pointerId);
    dragging.current = true;
    grabOffset.current = {
      x: centerX - point.x,
      z: centerZ - (point.z - groupOffsetZ),
    };
    onDraggingChange(true);
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current) return;
    event.stopPropagation();
    const point = event.ray.intersectPlane(dragPlane, new Vector3());
    if (!point) return;
    onMove(
      point.x + grabOffset.current.x,
      point.z - groupOffsetZ + grabOffset.current.z,
    );
  }

  function finishDragging(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current) return;
    event.stopPropagation();
    dragging.current = false;
    event.target.releasePointerCapture(event.pointerId);
    onDraggingChange(false);
    setHovered(false);
  }

  const dragHandlers = {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: finishDragging,
    onPointerCancel: finishDragging,
    onLostPointerCapture: () => {
      if (!dragging.current) return;
      dragging.current = false;
      onDraggingChange(false);
      setHovered(false);
    },
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      setHovered(true);
    },
    onPointerOut: () => {
      if (!dragging.current) setHovered(false);
    },
  };

  return (
    <group>
      <mesh
        position={[centerX, planeY, centerZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        {...dragHandlers}
      >
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial
          color="#0ea5e9"
          transparent
          opacity={hovered ? 0.09 : 0.012}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh
        position={[centerX + width * 0.32, planeY + 0.012, centerZ - depth * 0.32]}
        rotation={[-Math.PI / 2, 0, 0]}
        {...dragHandlers}
      >
        <torusGeometry args={[0.026, 0.005, 8, 24]} />
        <meshBasicMaterial color="#0ea5e9" />
      </mesh>
    </group>
  );
}


function AccessoryResizeHandle({
  centerX,
  centerZ,
  width,
  depth,
  cornerX,
  cornerZ,
  planeY,
  groupOffsetZ,
  onResize,
  onDraggingChange,
}: {
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  cornerX: -1 | 1;
  cornerZ: -1 | 1;
  planeY: number;
  groupOffsetZ: number;
  onResize: (width: number, depth: number) => void;
  onDraggingChange: (dragging: boolean) => void;
}) {
  const dragging = useRef(false);
  const [hovered, setHovered] = useState(false);
  const dragPlane = useMemo(() => new Plane(new Vector3(0, 1, 0), -planeY), [planeY]);

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.target.setPointerCapture(event.pointerId);
    dragging.current = true;
    onDraggingChange(true);
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current) return;
    event.stopPropagation();
    const point = event.ray.intersectPlane(dragPlane, new Vector3());
    if (!point) return;
    const localZ = point.z - groupOffsetZ;
    onResize(
      Math.max(12, Math.round(Math.abs(point.x - centerX) * 200)),
      Math.max(12, Math.round(Math.abs(localZ - centerZ) * 200)),
    );
  }

  function finishDragging(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current) return;
    event.stopPropagation();
    dragging.current = false;
    event.target.releasePointerCapture(event.pointerId);
    onDraggingChange(false);
    setHovered(false);
  }

  return (
    <mesh
      position={[centerX + cornerX * width / 2, planeY + 0.018, centerZ + cornerZ * depth / 2]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDragging}
      onPointerCancel={finishDragging}
      onLostPointerCapture={() => {
        if (!dragging.current) return;
        dragging.current = false;
        onDraggingChange(false);
        setHovered(false);
      }}
      onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }}
      onPointerOut={() => { if (!dragging.current) setHovered(false); }}
    >
      <sphereGeometry args={[hovered || dragging.current ? 0.032 : 0.025, 16, 16]} />
      <meshBasicMaterial color="#0284c7" />
    </mesh>
  );
}

function AccessoryResizeHandles({
  centerX,
  centerZ,
  width,
  depth,
  planeY,
  groupOffsetZ,
  onResize,
  onDraggingChange,
}: {
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  planeY: number;
  groupOffsetZ: number;
  onResize: (width: number, depth: number) => void;
  onDraggingChange: (dragging: boolean) => void;
}) {
  return (
    <>
      {([-1, 1] as const).flatMap((cornerX) =>
        ([-1, 1] as const).map((cornerZ) => (
          <AccessoryResizeHandle
            key={`${cornerX}:${cornerZ}`}
            centerX={centerX}
            centerZ={centerZ}
            width={width}
            depth={depth}
            cornerX={cornerX}
            cornerZ={cornerZ}
            planeY={planeY}
            groupOffsetZ={groupOffsetZ}
            onResize={onResize}
            onDraggingChange={onDraggingChange}
          />
        )),
      )}
    </>
  );
}

function CounterModel({
  model,
  params,
  color,
  onAccessoryPositionChange,
  onAccessorySizeChange,
  onAccessoryDragStateChange,
}: {
  model: QuoteModel;
  params: QuoteParams;
  color: string;
  onAccessoryPositionChange: (kind: AccessoryKind, x: number, z: number) => void;
  onAccessorySizeChange: (kind: AccessoryKind, width: number, depth: number) => void;
  onAccessoryDragStateChange: (dragging: boolean) => void;
}) {
  const isL = model.shape === "L";
  const isU = model.shape === "U";
  const width = params.length / 100;
  const depth = params.depth / 100;
  const returnDepth = params.returnLength / 100;
  const thickness = Math.max(params.thickness / 100, 0.018);
  const skirtHeight = params.skirt / 100;
  const backsplashHeight = params.backsplash / 100;
  const extension = Math.max(0, returnDepth - depth);
  const returnArmWidth = isL ? Math.min(depth, width) : isU ? Math.min(depth, width / 2) : 0;
  const hasSink = params.sink !== "none";
  const sinkNeedsCutout = params.sink === "sobrepor" || params.sink === "esculpida";
  const hasCooktop = params.cooktop !== "none";
  const footprint = useMemo(
    () => getCountertopOutline(model.shape, params.length, params.depth, params.returnLength),
    [model.shape, params.length, params.depth, params.returnLength],
  );
  const accessories = useMemo(
    () => getAccessoryLayout({
      shape: model.shape,
      length: params.length,
      depth: params.depth,
      returnLength: params.returnLength,
      sinkEnabled: hasSink,
      sinkWidth: params.sinkWidth,
      sinkDepth: params.sinkDepth,
      sinkOffsetX: params.sinkOffsetX,
      sinkOffsetZ: params.sinkOffsetZ,
      cooktopEnabled: hasCooktop,
      cooktopWidth: params.cooktopWidth,
      cooktopDepth: params.cooktopDepth,
      cooktopOffsetX: params.cooktopOffsetX,
      cooktopOffsetZ: params.cooktopOffsetZ,
    }),
    [
      model.shape, params.length, params.depth, params.returnLength, hasSink, params.sinkWidth, params.sinkDepth,
      params.sinkOffsetX, params.sinkOffsetZ, hasCooktop, params.cooktopWidth,
      params.cooktopDepth, params.cooktopOffsetX, params.cooktopOffsetZ,
    ],
  );
  const topShape = useMemo(() => {
    const shape = new Shape();
    footprint.forEach(([x, z], index) => {
      if (index === 0) shape.moveTo(x, z);
      else shape.lineTo(x, z);
    });
    shape.closePath();
    if (accessories.isValid) {
      if (sinkNeedsCutout) {
        shape.holes.push(accessoryHole(
          accessories.sink.width,
          accessories.sink.depth,
          accessories.sink.x,
          accessories.sink.z,
          params.sinkShape,
        ));
      }
      if (hasCooktop) {
        shape.holes.push(accessoryHole(
          accessories.cooktop.width,
          accessories.cooktop.depth,
          accessories.cooktop.x,
          accessories.cooktop.z,
        ));
      }
    }
    return shape;
  }, [footprint, accessories, sinkNeedsCutout, params.sinkShape, hasCooktop]);

  const rearWidth = Math.max(0.01, width - (isL ? returnArmWidth : isU ? 2 * returnArmWidth : 0));
  const rearCenterX = isL ? returnArmWidth / 2 : 0;
  const mainFrontWidth = Math.max(0.01, width - (isL ? returnArmWidth : isU ? 2 * returnArmWidth : 0));
  const mainFrontCenterX = isL ? returnArmWidth / 2 : 0;
  const faucetCount = Math.min(3, Math.max(0, Math.floor(params.faucetHoles)));
  const basinHeight = 0.11;
  const basinWall = 0.012;
  const basinColor = params.sink === "esculpida" ? color : "#aeb8c2";
  const sinkX = accessories.sink.x;
  const sinkZ = accessories.sink.z;
  const cooktopRadius = Math.min(accessories.cooktop.width, accessories.cooktop.depth) * 0.13;

  return (
    <group position={[0, 0, -extension / 2]}>
      <mesh position={[0, thickness / 2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <extrudeGeometry args={[topShape, { depth: thickness, bevelEnabled: false, curveSegments: 24, steps: 1 }]} />
        <meshStandardMaterial color={color} roughness={0.34} metalness={0.04} />
      </mesh>

      {/* Cotas da peça de pedra: medidas gerais e retornos, independentes dos acessórios. */}
      <DimensionGuide
        start={[-width / 2, thickness / 2 + 0.045, -depth / 2 - 0.14]}
        end={[width / 2, thickness / 2 + 0.045, -depth / 2 - 0.14]}
        label={`Comprimento: ${Math.round(params.length)} cm`}
        labelPosition={[0, thickness / 2 + 0.075, -depth / 2 - 0.14]}
      />
      <DimensionGuide
        start={[width / 2 + 0.14, thickness / 2 + 0.045, -depth / 2]}
        end={[width / 2 + 0.14, thickness / 2 + 0.045, depth / 2]}
        label={`Profundidade: ${Math.round(params.depth)} cm`}
        labelPosition={[width / 2 + 0.14, thickness / 2 + 0.075, 0]}
      />
      {(isL || isU) && (
        <>
          <DimensionGuide
            start={[-width / 2 + returnArmWidth / 2, thickness / 2 + 0.06, depth / 2 + extension]}
            end={[-width / 2 + returnArmWidth / 2 + returnArmWidth, thickness / 2 + 0.06, depth / 2 + extension]}
            label={`Largura do retorno: ${Math.round(returnArmWidth * 100)} cm`}
            labelPosition={[-width / 2 + returnArmWidth / 2, thickness / 2 + 0.09, depth / 2 + extension + 0.04]}
          />
          {isU && (
            <DimensionGuide
              start={[width / 2 - returnArmWidth, thickness / 2 + 0.06, depth / 2 + extension]}
              end={[width / 2, thickness / 2 + 0.06, depth / 2 + extension]}
              label={`Largura: ${Math.round(returnArmWidth * 100)} cm`}
              labelPosition={[width / 2 - returnArmWidth / 2, thickness / 2 + 0.09, depth / 2 + extension + 0.04]}
            />
          )}
          <DimensionGuide
            start={[-width / 2 - 0.14, thickness / 2 + 0.045, -depth / 2]}
            end={[-width / 2 - 0.14, thickness / 2 + 0.045, depth / 2 + extension]}
            label={`Retorno: ${Math.round(params.returnLength)} cm`}
            labelPosition={[-width / 2 - 0.14, thickness / 2 + 0.075, (extension / 2)]}
          />
          {isU && (
            <DimensionGuide
              start={[width / 2 + 0.28, thickness / 2 + 0.045, -depth / 2]}
              end={[width / 2 + 0.28, thickness / 2 + 0.045, depth / 2 + extension]}
              label={`Retorno: ${Math.round(params.returnLength)} cm`}
              labelPosition={[width / 2 + 0.28, thickness / 2 + 0.075, extension / 2]}
            />
          )}
        </>
      )}
      {(model.shape === "canto-reto" || model.shape === "canto-redondo") && (
        <Html position={[-width / 2, thickness / 2 + 0.075, depth / 2 + 0.08]} center distanceFactor={5} occlude={false}>
          <div className="whitespace-nowrap rounded bg-slate-950/80 px-1 py-0.5 text-[9px] font-medium text-white shadow-sm">
            Medidas externas: {Math.round(params.length)} × {Math.round(params.depth)} cm
          </div>
        </Html>
      )}
      <Html position={[0, thickness / 2 + 0.07, depth / 2 + extension + 0.16]} center distanceFactor={5} occlude={false}>
        <div className="whitespace-nowrap rounded bg-slate-950/75 px-1 py-0.5 text-[8px] font-medium text-white shadow-sm">
          Espessura: {Math.round(params.thickness)} cm
          {params.backsplash > 0 ? ` · Frontão: ${Math.round(params.backsplash)} cm` : ""}
          {params.skirt > 0 ? ` · Saia: ${Math.round(params.skirt)} cm` : ""}
        </div>
      </Html>

      {backsplashHeight > 0 && (
        <>
          <DimensionGuide
            start={[-rearWidth / 2 + rearCenterX, thickness / 2 + backsplashHeight + 0.055, -depth / 2 - 0.015]}
            end={[rearWidth / 2 + rearCenterX, thickness / 2 + backsplashHeight + 0.055, -depth / 2 - 0.015]}
            label={`Frontão · largura: ${Math.round(rearWidth * 100)} cm`}
            labelPosition={[rearCenterX, thickness / 2 + backsplashHeight + 0.085, -depth / 2 - 0.015]}
          />
          <DimensionGuide
            start={[rearCenterX + rearWidth / 2 + 0.055, thickness / 2, -depth / 2 - 0.015]}
            end={[rearCenterX + rearWidth / 2 + 0.055, thickness / 2 + backsplashHeight, -depth / 2 - 0.015]}
            label={`Altura: ${Math.round(params.backsplash)} cm`}
            labelPosition={[rearCenterX + rearWidth / 2 + 0.08, thickness / 2 + backsplashHeight / 2, -depth / 2 - 0.015]}
          />
          <StonePiece
            position={[rearCenterX, thickness / 2 + backsplashHeight / 2, -depth / 2 - 0.015]}
            size={[rearWidth, backsplashHeight, 0.03]}
            color={color}
          />
          {(isL || isU) && extension > 0.01 && (
            <>
              <StonePiece
                position={[-width / 2 + returnArmWidth, thickness / 2 + backsplashHeight / 2, depth / 2 + extension / 2]}
                size={[0.03, backsplashHeight, extension]}
                color={color}
              />
              {isU && (
                <StonePiece
                  position={[width / 2 - returnArmWidth, thickness / 2 + backsplashHeight / 2, depth / 2 + extension / 2]}
                  size={[0.03, backsplashHeight, extension]}
                  color={color}
                />
              )}
            </>
          )}
        </>
      )}

      {(isL || isU) && extension > 0.01 && backsplashHeight > 0 && (
        <>
          <DimensionGuide
            start={[-width / 2 + 0.015, thickness / 2 + backsplashHeight + 0.055, depth / 2]}
            end={[-width / 2 + 0.015, thickness / 2 + backsplashHeight + 0.055, depth / 2 + extension]}
            label={`Frontão lateral: ${Math.round(extension * 100)} cm`}
            labelPosition={[-width / 2 + 0.015, thickness / 2 + backsplashHeight + 0.085, depth / 2 + extension / 2]}
          />
          {isU && (
            <DimensionGuide
              start={[width / 2 - 0.015, thickness / 2 + backsplashHeight + 0.055, depth / 2]}
              end={[width / 2 - 0.015, thickness / 2 + backsplashHeight + 0.055, depth / 2 + extension]}
              label={`Frontão lateral: ${Math.round(extension * 100)} cm`}
              labelPosition={[width / 2 - 0.015, thickness / 2 + backsplashHeight + 0.085, depth / 2 + extension / 2]}
            />
          )}
        </>
      )}

      {skirtHeight > 0 && (
        <>
          <DimensionGuide
            start={[-mainFrontWidth / 2 + mainFrontCenterX, -thickness / 2 - skirtHeight - 0.055, depth / 2 - 0.015]}
            end={[mainFrontWidth / 2 + mainFrontCenterX, -thickness / 2 - skirtHeight - 0.055, depth / 2 - 0.015]}
            label={`Saia · largura: ${Math.round(mainFrontWidth * 100)} cm`}
            labelPosition={[mainFrontCenterX, -thickness / 2 - skirtHeight - 0.085, depth / 2 - 0.015]}
          />
          <DimensionGuide
            start={[mainFrontCenterX + mainFrontWidth / 2 + 0.055, -thickness / 2, depth / 2 - 0.015]}
            end={[mainFrontCenterX + mainFrontWidth / 2 + 0.055, -thickness / 2 - skirtHeight, depth / 2 - 0.015]}
            label={`Altura: ${Math.round(params.skirt)} cm`}
            labelPosition={[mainFrontCenterX + mainFrontWidth / 2 + 0.08, -thickness / 2 - skirtHeight / 2, depth / 2 - 0.015]}
          />
          <StonePiece
            position={[mainFrontCenterX, -thickness / 2 - skirtHeight / 2, depth / 2 - 0.015]}
            size={[mainFrontWidth, skirtHeight, 0.03]}
            color={color}
          />
          {(isL || isU) && extension > 0.01 && (
            <>
              <StonePiece
                position={[-width / 2 + returnArmWidth / 2, -thickness / 2 - skirtHeight / 2, depth / 2 + extension - 0.015]}
                size={[returnArmWidth, skirtHeight, 0.03]}
                color={color}
              />
              {isU && (
                <StonePiece
                  position={[width / 2 - returnArmWidth / 2, -thickness / 2 - skirtHeight / 2, depth / 2 + extension - 0.015]}
                  size={[returnArmWidth, skirtHeight, 0.03]}
                  color={color}
                />
              )}
            </>
          )}
        </>
      )}

      {(isL || isU) && extension > 0.01 && skirtHeight > 0 && (
        <>
          <DimensionGuide
            start={[-width / 2 + returnArmWidth / 2, -thickness / 2 - skirtHeight - 0.055, depth / 2 + extension - 0.015]}
            end={[-width / 2 + returnArmWidth / 2 + returnArmWidth, -thickness / 2 - skirtHeight - 0.055, depth / 2 + extension - 0.015]}
            label={`Saia do retorno: ${Math.round(returnArmWidth * 100)} × ${Math.round(params.skirt)} cm`}
            labelPosition={[-width / 2 + returnArmWidth / 2, -thickness / 2 - skirtHeight - 0.085, depth / 2 + extension + 0.035]}
          />
          {isU && (
            <DimensionGuide
              start={[width / 2 - returnArmWidth, -thickness / 2 - skirtHeight - 0.055, depth / 2 + extension - 0.015]}
              end={[width / 2, -thickness / 2 - skirtHeight - 0.055, depth / 2 + extension - 0.015]}
              label={`Saia do retorno: ${Math.round(returnArmWidth)} × ${Math.round(params.skirt)} cm`}
              labelPosition={[width / 2 - returnArmWidth / 2, -thickness / 2 - skirtHeight - 0.085, depth / 2 + extension + 0.035]}
            />
          )}
        </>
      )}

      {hasSink && params.sink !== "apoio" && (
        <group position={[sinkX, 0, sinkZ]}>
          {params.sinkShape === "oval" ? (
            <mesh
              position={[0, -thickness / 2 - basinHeight / 2, 0]}
              scale={[accessories.sink.width / 2, basinHeight, accessories.sink.depth / 2]}
            >
              <sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
              <meshStandardMaterial color={basinColor} roughness={0.28} metalness={params.sink === "sobrepor" ? 0.42 : 0.02} side={DoubleSide} />
            </mesh>
          ) : (
            <>
              <StonePiece
                position={[0, -thickness / 2 - basinHeight, 0]}
                size={[accessories.sink.width - basinWall * 2, 0.012, accessories.sink.depth - basinWall * 2]}
                color={basinColor}
                metalness={params.sink === "sobrepor" ? 0.45 : 0.02}
              />
              <StonePiece
                position={[-accessories.sink.width / 2 + basinWall / 2, -thickness / 2 - basinHeight / 2, 0]}
                size={[basinWall, basinHeight, accessories.sink.depth]}
                color={basinColor}
                metalness={params.sink === "sobrepor" ? 0.45 : 0.02}
              />
              <StonePiece
                position={[accessories.sink.width / 2 - basinWall / 2, -thickness / 2 - basinHeight / 2, 0]}
                size={[basinWall, basinHeight, accessories.sink.depth]}
                color={basinColor}
                metalness={params.sink === "sobrepor" ? 0.45 : 0.02}
              />
              <StonePiece
                position={[0, -thickness / 2 - basinHeight / 2, -accessories.sink.depth / 2 + basinWall / 2]}
                size={[accessories.sink.width, basinHeight, basinWall]}
                color={basinColor}
                metalness={params.sink === "sobrepor" ? 0.45 : 0.02}
              />
              <StonePiece
                position={[0, -thickness / 2 - basinHeight / 2, accessories.sink.depth / 2 - basinWall / 2]}
                size={[accessories.sink.width, basinHeight, basinWall]}
                color={basinColor}
                metalness={params.sink === "sobrepor" ? 0.45 : 0.02}
              />
            </>
          )}
        </group>
      )}

      {hasSink && params.sink === "apoio" && (
        <group position={[sinkX, thickness / 2 + 0.07, sinkZ]}>
          <mesh scale={[accessories.sink.width, 0.14, accessories.sink.depth]}>
            <cylinderGeometry args={[0.5, 0.28, 1, 40, 1, true]} />
            <meshStandardMaterial color="#d8dde2" metalness={0.42} roughness={0.24} side={DoubleSide} />
          </mesh>
          <mesh position={[0, -0.055, 0]} scale={[accessories.sink.width * 0.28, 0.008, accessories.sink.depth * 0.28]}>
            <cylinderGeometry args={[1, 1, 1, 40]} />
            <meshStandardMaterial color="#87919b" roughness={0.3} />
          </mesh>
        </group>
      )}

      {faucetCount > 0 && hasSink && Array.from({ length: faucetCount }, (_, index) => (
        <mesh
          key={index}
          position={[
            sinkX + (index - (faucetCount - 1) / 2) * 0.055,
            thickness / 2 + 0.002,
            sinkZ - accessories.sink.depth / 2 - 0.055,
          ]}
        >
          <cylinderGeometry args={[0.012, 0.012, 0.004, 24]} />
          <meshStandardMaterial color="#252b32" roughness={0.4} />
        </mesh>
      ))}

      {hasSink && (
        <>
        <AccessoryDragSurface
          centerX={sinkX}
          centerZ={sinkZ}
          width={accessories.sink.width}
          depth={accessories.sink.depth}
          planeY={thickness / 2 + 0.035}
          groupOffsetZ={-extension / 2}
          onMove={(x, z) => onAccessoryPositionChange("sink", x, z)}
          onDraggingChange={onAccessoryDragStateChange}
        />
        <AccessoryResizeHandles
          centerX={sinkX}
          centerZ={sinkZ}
          width={accessories.sink.width}
          depth={accessories.sink.depth}
          planeY={thickness / 2 + 0.035}
          groupOffsetZ={-extension / 2}
          onResize={(width, depth) => onAccessorySizeChange("sink", width, depth)}
          onDraggingChange={onAccessoryDragStateChange}
        />
        <DimensionGuide
          start={[sinkX - accessories.sink.width / 2, thickness / 2 + 0.065, sinkZ - accessories.sink.depth / 2 - 0.075]}
          end={[sinkX + accessories.sink.width / 2, thickness / 2 + 0.065, sinkZ - accessories.sink.depth / 2 - 0.075]}
          label={`Cuba: ${Math.round(accessories.sink.width * 100)} cm`}
          labelPosition={[sinkX, thickness / 2 + 0.095, sinkZ - accessories.sink.depth / 2 - 0.075]}
        />
        <DimensionGuide
          start={[sinkX + accessories.sink.width / 2 + 0.075, thickness / 2 + 0.065, sinkZ - accessories.sink.depth / 2]}
          end={[sinkX + accessories.sink.width / 2 + 0.075, thickness / 2 + 0.065, sinkZ + accessories.sink.depth / 2]}
          label={` ${Math.round(accessories.sink.depth * 100)} cm`}
          labelPosition={[sinkX + accessories.sink.width / 2 + 0.075, thickness / 2 + 0.095, sinkZ]}
        />
        </>
      )}

      {hasCooktop && (
        <>
        <AccessoryDragSurface
          centerX={accessories.cooktop.x}
          centerZ={accessories.cooktop.z}
          width={accessories.cooktop.width}
          depth={accessories.cooktop.depth}
          planeY={thickness / 2 + 0.035}
          groupOffsetZ={-extension / 2}
          onMove={(x, z) => onAccessoryPositionChange("cooktop", x, z)}
          onDraggingChange={onAccessoryDragStateChange}
        />
        <AccessoryResizeHandles
          centerX={accessories.cooktop.x}
          centerZ={accessories.cooktop.z}
          width={accessories.cooktop.width}
          depth={accessories.cooktop.depth}
          planeY={thickness / 2 + 0.035}
          groupOffsetZ={-extension / 2}
          onResize={(width, depth) => onAccessorySizeChange("cooktop", width, depth)}
          onDraggingChange={onAccessoryDragStateChange}
        />
        <DimensionGuide
          start={[accessories.cooktop.x - accessories.cooktop.width / 2, thickness / 2 + 0.075, accessories.cooktop.z - accessories.cooktop.depth / 2 - 0.085]}
          end={[accessories.cooktop.x + accessories.cooktop.width / 2, thickness / 2 + 0.075, accessories.cooktop.z - accessories.cooktop.depth / 2 - 0.085]}
          label={`Cooktop: ${Math.round(accessories.cooktop.width * 100)} cm`}
          labelPosition={[accessories.cooktop.x, thickness / 2 + 0.105, accessories.cooktop.z - accessories.cooktop.depth / 2 - 0.085]}
        />
        <DimensionGuide
          start={[accessories.cooktop.x + accessories.cooktop.width / 2 + 0.085, thickness / 2 + 0.075, accessories.cooktop.z - accessories.cooktop.depth / 2]}
          end={[accessories.cooktop.x + accessories.cooktop.width / 2 + 0.085, thickness / 2 + 0.075, accessories.cooktop.z + accessories.cooktop.depth / 2]}
          label={`${Math.round(accessories.cooktop.depth * 100)} cm`}
          labelPosition={[accessories.cooktop.x + accessories.cooktop.width / 2 + 0.085, thickness / 2 + 0.105, accessories.cooktop.z]}
        />
        </>
      )}

      {hasCooktop && (
        <group position={[accessories.cooktop.x, thickness / 2 + 0.006, accessories.cooktop.z]}>
          <mesh>
            <boxGeometry args={[accessories.cooktop.width + 0.035, 0.012, accessories.cooktop.depth + 0.035]} />
            <meshStandardMaterial color="#161b22" roughness={0.22} metalness={0.18} />
          </mesh>
          {Array.from({ length: 4 }, (_, index) => {
            const x = (index % 2 === 0 ? -1 : 1) * accessories.cooktop.width * 0.23;
            const z = (index < 2 ? -1 : 1) * accessories.cooktop.depth * 0.23;
            return (
              <group key={index} position={[x, 0.009, z]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[cooktopRadius, 0.005, 8, 32]} />
                  <meshStandardMaterial color={params.cooktop === "gas" ? "#858b91" : "#d9dde2"} metalness={0.72} roughness={0.28} />
                </mesh>
                {params.cooktop === "gas" ? (
                  <>
                    <mesh>
                      <cylinderGeometry args={[cooktopRadius * 0.38, cooktopRadius * 0.38, 0.006, 24]} />
                      <meshStandardMaterial color="#292f36" roughness={0.5} />
                    </mesh>
                    <StonePiece position={[0, 0.004, 0]} size={[cooktopRadius * 2.1, 0.006, 0.008]} color="#242a31" />
                    <StonePiece position={[0, 0.004, 0]} size={[0.008, 0.006, cooktopRadius * 2.1]} color="#242a31" />
                  </>
                ) : (
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[cooktopRadius * 0.72, 0.0025, 8, 32]} />
                    <meshStandardMaterial color="#d9dde2" roughness={0.32} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}

export function Quote3DModule({ materials }: { materials: MaterialChoice[] }) {
  const [category, setCategory] = useState<string>(QUOTE_CATEGORIES[0].id);
  const [model, setModel] = useState<QuoteModel>(QUOTE_MODELS[0]);
  const [params, setParams] = useState<QuoteParams>(model.defaults);
  const [materialId, setMaterialId] = useState(materials[0]?.id ?? "");
  const [extras, setExtras] = useState<Extra[]>([]);
  const [search, setSearch] = useState("");
  const [client, setClient] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingProject, setEditingProject] = useState(false);
  const [isDraggingAccessory, setIsDraggingAccessory] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("isometrica");

  useEffect(() => {
    void supabase.from("quote_extras").select("code,name,unit,price").then(({ data, error }) => {
      if (error) toast.error("Não foi possível carregar os extras de orçamento.");
      else setExtras((data ?? []) as Extra[]);
    });
  }, []);

  useEffect(() => {
    if (!materialId && materials[0]) setMaterialId(materials[0].id);
  }, [materialId, materials]);

  const selectedMaterial = materials.find((material) => material.id === materialId);
  const pricing = priceQuote(model, params, Number(selectedMaterial?.price_per_m2 ?? 0), extras);
  const accessoryLayout = getAccessoryLayout({
    shape: model.shape,
    length: params.length,
    depth: params.depth,
    returnLength: params.returnLength,
    sinkEnabled: params.sink !== "none",
    sinkWidth: params.sinkWidth, sinkDepth: params.sinkDepth,
    sinkOffsetX: params.sinkOffsetX, sinkOffsetZ: params.sinkOffsetZ,
    cooktopEnabled: params.cooktop !== "none",
    cooktopWidth: params.cooktopWidth, cooktopDepth: params.cooktopDepth,
    cooktopOffsetX: params.cooktopOffsetX, cooktopOffsetZ: params.cooktopOffsetZ,
  });
  const filteredModels = QUOTE_MODELS.filter((item) => item.category === category && item.name.toLowerCase().includes(search.toLowerCase()));

  function updateParam<K extends keyof QuoteParams>(key: K, value: QuoteParams[K]) {
    setParams((current) => ({ ...current, [key]: value }));
  }

  function updateAccessoryOffset(key: "sinkOffsetX" | "sinkOffsetZ" | "cooktopOffsetX" | "cooktopOffsetZ", value: number) {
    const isX = key.endsWith("X");
    const size = key.startsWith("sink") ? (isX ? params.sinkWidth : params.sinkDepth) : (isX ? params.cooktopWidth : params.cooktopDepth);
    const footprint = getCountertopOutline(model.shape, params.length, params.depth, params.returnLength);
    const coordinates = footprint.map(([x, z]) => isX ? x : z);
    const min = Math.min(...coordinates);
    const max = Math.max(...coordinates);
    const minOffset = (min * 100) + size / 2 + 3.5;
    const maxOffset = (max * 100) - size / 2 - 3.5;
    const next = minOffset > maxOffset ? (min + max) * 50 : Math.max(minOffset, Math.min(maxOffset, value));
    updateParam(key, next);
  }

  function updateAccessoryPosition(kind: AccessoryKind, x: number, z: number) {
    const xKey = kind === "sink" ? "sinkOffsetX" : "cooktopOffsetX";
    const zKey = kind === "sink" ? "sinkOffsetZ" : "cooktopOffsetZ";
    updateAccessoryOffset(xKey, Math.round(x * 100));
    updateAccessoryOffset(zKey, Math.round(z * 100));
  }

  function updateAccessorySize(key: "sinkWidth" | "sinkDepth" | "cooktopWidth" | "cooktopDepth", value: number) {
    const max = key.endsWith("Width") ? params.length - 8 : params.depth - 8;
    updateParam(key, Math.max(12, Math.min(Math.max(12, max), value)));
  }

  function updateAccessoryDimensions(kind: AccessoryKind, width: number, depth: number) {
    if (kind === "sink") {
      updateAccessorySize("sinkWidth", width);
      updateAccessorySize("sinkDepth", depth);
    } else {
      updateAccessorySize("cooktopWidth", width);
      updateAccessorySize("cooktopDepth", depth);
    }
  }

  async function saveDraft() {
    if (!client.trim() || !materialId) { toast.error("Informe o cliente e selecione uma pedra."); return; }
    if (accessoryLayout.overlaps) { toast.error("A cuba e o cooktop estão muito próximos ou sobrepostos. Ajuste as posições antes de salvar."); return; }
    if (!accessoryLayout.fitsFootprint) { toast.error("A cuba ou o cooktop ultrapassa o contorno útil da bancada. Ajuste as posições ou dimensões."); return; }
    setSaving(true);
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        toast.error("Sua sessão expirou. Faça login novamente.");
        return;
      }
      const { error } = await supabase.from("quotes").insert({
        client_name: client.trim(), phone: phone.trim() || null, model_id: model.id,
        params, material_id: materialId, area_m2: pricing.area, total: pricing.total,
        breakdown: pricing.lines, status: "rascunho", created_by: userData.user.id,
      });
      if (error) {
        console.error("Erro ao salvar orçamento 3D:", error);
        toast.error("Não foi possível salvar o orçamento. Verifique a migração e as permissões do banco.");
      } else {
        toast.success("Orçamento salvo como rascunho.");
      }
    } catch (error) {
      console.error("Erro inesperado ao salvar orçamento 3D:", error);
      toast.error("Ocorreu um erro inesperado ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (!editingProject) return <QuoteProjectLibrary onSelect={(selected) => { setModel(selected); setParams(selected.defaults); setCategory(selected.category); setEditingProject(true); }} />;

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><Button type="button" variant="outline" size="sm" className="mb-3" onClick={() => setEditingProject(false)}><ArrowLeft className="mr-2 size-4" /> Biblioteca de projetos</Button><h2 className="text-2xl font-bold">Configurar projeto</h2><p className="text-sm text-muted-foreground">{model.name} · ajuste medidas, material e componentes.</p></div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><Rotate3D className="size-4"/> Arraste para girar · scroll para zoom</div>
    </div>
    <div className="flex flex-wrap gap-2">{QUOTE_CATEGORIES.map((item) => <Button key={item.id} variant={category === item.id ? "default" : "outline"} onClick={() => {
      setCategory(item.id); const first = QUOTE_MODELS.find((entry) => entry.category === item.id);
      if (first) { setModel(first); setParams(first.defaults); }
    }}>{item.name}</Button>)}</div>
    <div className="grid gap-4 xl:grid-cols-[minmax(260px,320px)_minmax(0,1fr)_minmax(260px,320px]">
      <section className="space-y-3 rounded-xl border p-3">
        <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input className="pl-9" placeholder="Buscar modelo..." value={search} onChange={(event) => setSearch(event.target.value)}/></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">{filteredModels.map((item) => <button key={item.id} onClick={() => { setModel(item); setParams(item.defaults); }} className={`rounded-lg border p-3 text-left transition ${model.id === item.id ? "border-primary bg-primary/5" : "hover:bg-muted"}`}>
          <div className="flex items-center gap-2"><Box className="size-4"/><span className="font-medium">{item.name}</span></div><span className="text-xs text-muted-foreground">{item.defaults.length} × {item.defaults.depth} cm</span>
        </button>)}</div>
      </section>
      <section className="overflow-hidden rounded-xl border bg-transparent">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-2">
          <span className="text-xs font-medium text-muted-foreground">Vistas do projeto</span>
          <div className="flex flex-wrap gap-1">
            <Button type="button" size="sm" variant={cameraPreset === "frontal" ? "default" : "outline"} onClick={() => setCameraPreset("frontal")}>Frontal</Button>
            <Button type="button" size="sm" variant={cameraPreset === "superior" ? "default" : "outline"} onClick={() => setCameraPreset("superior")}>Superior</Button>
            <Button type="button" size="sm" variant={cameraPreset === "isometrica" ? "default" : "outline"} onClick={() => setCameraPreset("isometrica")}>Isométrica</Button>
          </div>
        </div>
        <div className="h-[360px] min-h-[300px]"><Canvas gl={{ alpha: true, preserveDrawingBuffer: true }} camera={{ position: [2.8, 2.3, 3.5], fov: 40 }}><CameraPresetController preset={cameraPreset} distance={Math.max(params.length, params.returnLength, params.depth) / 100 * 1.15}/><ambientLight intensity={0.8}/><directionalLight position={[4, 6, 4]} intensity={1.4}/><CounterModel model={model} params={params} color={selectedMaterial?.color ?? "#777777"} onAccessoryPositionChange={updateAccessoryPosition} onAccessorySizeChange={updateAccessoryDimensions} onAccessoryDragStateChange={setIsDraggingAccessory}/><OrbitControls makeDefault enabled={!isDraggingAccessory}/></Canvas></div>
        <div className="border-t p-3">
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-primary"><Move className="size-4" /> Cotas da peça e dos acessórios</div>
          <div className="text-xs text-muted-foreground">As linhas azuis mostram comprimento, profundidade e retornos da pedra, além das medidas individuais da cuba e do cooktop. Espessura, frontão e saia também aparecem identificados. As cotas acompanham as alterações do projeto.</div>
          <div className="mt-2 border-t pt-2"><div className="font-semibold">{model.name}</div><div className="text-xs text-muted-foreground">Modelo 3D ajustável · medidas em centímetros · prévia visual, não desenho de fabricação</div></div>
        </div>
      </section>
      <section className="space-y-4 rounded-xl border p-4">
        <h3 className="font-semibold">Personalizar</h3>
        <div className="grid grid-cols-2 gap-3">
          {(["length", "depth", "thickness"] as const).map((key) => <div key={key} className="space-y-1"><Label>{key === "length" ? "Comprimento (cm)" : key === "depth" ? "Profundidade (cm)" : "Espessura (cm)"}</Label><Input type="number" min={key === "length" && model.shape === "U" ? params.depth * 2 : key === "length" && model.shape === "L" ? params.depth : 1} value={params[key]} onChange={(event) => { const value = Math.max(1, Number(event.target.value) || 1); if (key === "length" && model.shape === "U") updateParam(key, Math.max(params.depth * 2, value)); else if (key === "length" && model.shape === "L") updateParam(key, Math.max(params.depth, value)); else if (key === "depth" && model.shape === "U") updateParam(key, Math.min(params.length / 2, value)); else if (key === "depth" && model.shape === "L") updateParam(key, Math.min(params.length, value)); else updateParam(key, value); }}/></div>)}
          {(model.shape === "L" || model.shape === "U") && <div className="space-y-1"><Label>{model.shape === "U" ? "Retornos (cm)" : "Retorno (cm)"}</Label><Input type="number" min="1" value={params.returnLength} onChange={(event) => updateParam("returnLength", Math.max(1, Number(event.target.value) || 1))}/></div>}
          <div className="space-y-1"><Label>Frontão (cm)</Label><Input type="number" min="0" value={params.backsplash} onChange={(event) => updateParam("backsplash", Math.max(0, Number(event.target.value) || 0))}/></div>
          <div className="space-y-1"><Label>Saia (cm)</Label><Input type="number" min="0" value={params.skirt} onChange={(event) => updateParam("skirt", Math.max(0, Number(event.target.value) || 0))}/></div>
          <div className="col-span-2 space-y-3 rounded-lg border p-3">
            <div className="font-semibold">Cuba e recorte</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label>Tipo de cuba</Label>
                <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={params.sink} onChange={(event) => updateParam("sink", event.target.value as QuoteParams["sink"])}>
                  <option value="none">Sem cuba</option>
                  <option value="sobrepor">Cuba inox / recorte</option>
                  <option value="esculpida">Cuba esculpida</option>
                  <option value="apoio">Cuba de apoio</option>
                </select>
              </div>
              {params.sink !== "none" && (
                <>
                  <div className="col-span-2 space-y-1">
                    <Label>Formato da cuba</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={params.sinkShape} onChange={(event) => updateParam("sinkShape", event.target.value as QuoteParams["sinkShape"])}>
                      <option value="retangular">Retangular</option>
                      <option value="oval">Oval</option>
                    </select>
                  </div>
                  <div className="space-y-1"><Label>Largura da cuba (cm)</Label><Input type="number" min="12" max={Math.max(12, params.length - 8)} value={params.sinkWidth} onChange={(event) => updateAccessorySize("sinkWidth", Number(event.target.value) || 12)}/></div>
                  <div className="space-y-1"><Label>Profundidade da cuba (cm)</Label><Input type="number" min="12" max={Math.max(12, params.depth - 8)} value={params.sinkDepth} onChange={(event) => updateAccessorySize("sinkDepth", Number(event.target.value) || 12)}/></div>
                  <div className="space-y-1"><Label>Posição X (cm)</Label><Input type="number" value={params.sinkOffsetX} onChange={(event) => updateAccessoryOffset("sinkOffsetX", Number(event.target.value) || 0)}/></div>
                  <div className="space-y-1"><Label>Posição Z (cm)</Label><Input type="number" value={params.sinkOffsetZ} onChange={(event) => updateAccessoryOffset("sinkOffsetZ", Number(event.target.value) || 0)}/></div>
                </>
              )}
              <p className="col-span-2 text-xs text-muted-foreground">Posição relativa ao centro do tampo: X negativo move para a esquerda; Z negativo move para o fundo.</p>
            </div>
          </div>
          <div className="col-span-2 space-y-3 rounded-lg border p-3">
            <div className="font-semibold">Cooktop</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label>Tipo</Label>
                <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={params.cooktop} onChange={(event) => updateParam("cooktop", event.target.value as QuoteParams["cooktop"])}>
                  <option value="none">Sem cooktop</option>
                  <option value="gas">Cooktop a gás</option>
                  <option value="inducao">Cooktop por indução</option>
                </select>
              </div>
              {params.cooktop !== "none" && (
                <>
                  <div className="space-y-1"><Label>Largura do cooktop (cm)</Label><Input type="number" min="12" max={Math.max(12, params.length - 8)} value={params.cooktopWidth} onChange={(event) => updateAccessorySize("cooktopWidth", Number(event.target.value) || 12)}/></div>
                  <div className="space-y-1"><Label>Profundidade do cooktop (cm)</Label><Input type="number" min="12" max={Math.max(12, params.depth - 8)} value={params.cooktopDepth} onChange={(event) => updateAccessorySize("cooktopDepth", Number(event.target.value) || 12)}/></div>
                  <div className="space-y-1"><Label>Posição X (cm)</Label><Input type="number" value={params.cooktopOffsetX} onChange={(event) => updateAccessoryOffset("cooktopOffsetX", Number(event.target.value) || 0)}/></div>
                  <div className="space-y-1"><Label>Posição Z (cm)</Label><Input type="number" value={params.cooktopOffsetZ} onChange={(event) => updateAccessoryOffset("cooktopOffsetZ", Number(event.target.value) || 0)}/></div>
                </>
              )}
              <p className="col-span-2 text-xs text-muted-foreground">O painel é representado sobre a pedra e o recorte técnico fica abaixo dele.</p>
            </div>
          </div>
          <div className="space-y-1"><Label>Furos para torneira</Label><Input type="number" min="0" max="3" value={params.faucetHoles} onChange={(event) => updateParam("faucetHoles", Math.min(3, Math.max(0, Number(event.target.value) || 0)))}/></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={params.miter45} onChange={(event) => updateParam("miter45", event.target.checked)}/> Acabamento 45°</label>
          <div className="col-span-2 space-y-1"><Label>Material</Label><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={materialId} onChange={(event) => setMaterialId(event.target.value)} disabled={!materials.length}><option value="" disabled>{materials.length ? "Selecione uma pedra" : "Nenhum material cadastrado"}</option>{materials.map((material) => <option key={material.id} value={material.id}>{material.name} — R$ {Number(material.price_per_m2 ?? 0).toFixed(2)}/m²</option>)}</select>{!materials.length && <p className="text-xs text-destructive">Cadastre materiais na aba Materiais para gerar orçamentos.</p>}</div>
        </div>
        {!accessoryLayout.isValid && <div role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive">{accessoryLayout.overlaps ? "A cuba e o cooktop estão sobrepostos ou sem espaço de segurança. Mova os acessórios ou ajuste as dimensões." : "A cuba ou o cooktop ultrapassa o contorno útil da bancada. Mova o acessório ou ajuste suas dimensões."} O orçamento não poderá ser salvo enquanto houver conflito.</div>}
        <div className="rounded-lg bg-muted p-3"><div className="flex justify-between text-sm"><span>Área estimada</span><strong>{pricing.area.toFixed(2)} m²</strong></div>{pricing.lines.map((line, index) => <div key={index} className="flex justify-between gap-2 py-1 text-sm"><span>{line.label}</span><span>R$ {line.total.toFixed(2)}</span></div>)}<div className="mt-2 flex justify-between border-t pt-2 text-lg font-bold"><span>Total</span><span>R$ {pricing.total.toFixed(2)}</span></div></div>
        <div className="space-y-2"><Label>Cliente</Label><Input value={client} onChange={(event) => setClient(event.target.value)} placeholder="Nome do cliente"/><Label>Telefone (opcional)</Label><Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="WhatsApp"/></div>
        <Button className="w-full" onClick={() => void saveDraft()} disabled={saving || !accessoryLayout.isValid || !materials.length || !materialId || !client.trim()}>{saving ? "Salvando..." : "Salvar orçamento (rascunho)"}</Button>
      </section>
    </div>
  </div>;
}
