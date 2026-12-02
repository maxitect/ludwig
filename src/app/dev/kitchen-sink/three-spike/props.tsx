"use client";

import { useMemo } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Vector2,
  Vector3,
} from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { PAWN_PATH } from "@/puzzles/_shared/chess-board/piece-paths";
import { Block, Solid, toonGradient } from "@/components/three/solid";
import type { Palette } from "@/components/three/palette";
import { usePalette } from "@/components/three/use-palette";
import { DeskBase, SpikeCanvas } from "./scene-kit";

const arc = (cx: number, cy: number, r: number, from: number, to: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return new Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a));
  });

const BASE = [[0, 0], [0.3, 0], [0.3, 0.05], [0.26, 0.09], [0.2, 0.13]];

export const PAWN_PROFILE = [
  ...BASE.map(([x, y]) => new Vector2(x, y)),
  new Vector2(0.11, 0.3),
  new Vector2(0.1, 0.42),
  new Vector2(0.2, 0.46),
  new Vector2(0.2, 0.5),
  new Vector2(0.1, 0.54),
  ...arc(0, 0.7, 0.17, -50, 90, 7),
];

export const BISHOP_PROFILE = [
  ...BASE.map(([x, y]) => new Vector2(x, y)),
  new Vector2(0.11, 0.34),
  new Vector2(0.1, 0.58),
  new Vector2(0.2, 0.62),
  new Vector2(0.2, 0.66),
  new Vector2(0.1, 0.7),
  new Vector2(0.17, 0.8),
  new Vector2(0.2, 0.92),
  new Vector2(0.14, 1.08),
  new Vector2(0.05, 1.16),
  new Vector2(0.09, 1.2),
  new Vector2(0.09, 1.25),
  ...arc(0, 1.26, 0.08, 20, 90, 4),
];

/** A profile turned about the y axis; `segments` is high enough that facets never show in the silhouette. */
export const turned = (profile: Vector2[], segments = 40) => new LatheGeometry(profile, segments);

/**
 * An inverted-hull outline: a copy pushed out along its smooth normals and drawn back faces only, so the visible rim of
 * the solid is a constant-width line from any angle. Needs smooth normals: right for a lathe, wrong for a box (gaps at corners).
 */
export function hullGeometry(source: BufferGeometry, thickness: number) {
  const geometry = source.clone();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const next = new Float32Array(position.count * 3);
  const p = new Vector3();
  const n = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    n.fromBufferAttribute(normal, i).normalize();
    p.addScaledVector(n, thickness);
    next.set([p.x, p.y, p.z], i * 3);
  }
  geometry.setAttribute("position", new BufferAttribute(next, 3));
  return geometry;
}

export type Outline = "edges" | "hull" | "both";

type PartProps = {
  geometry: BufferGeometry;
  colour: Palette["sheet"];
  line: Palette["line"];
  outline?: Outline;
  position?: [number, number, number];
  rotation?: [number, number, number];
};

/** A toon solid with a chosen outline method: crease edges (`EdgesGeometry`), an inverted hull, or both. */
function Turned({ geometry, colour, line, outline, ...group }: PartProps) {
  const hull = useMemo(() => (outline === "edges" ? null : hullGeometry(geometry, 0.025)), [geometry, outline]);
  return (
    <group {...group}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshToonMaterial color={colour} gradientMap={toonGradient()} />
      </mesh>
      {outline !== "hull" && (
        <lineSegments>
          <edgesGeometry args={[geometry, 30]} />
          <lineBasicMaterial color={line} />
        </lineSegments>
      )}
      {hull && (
        <mesh geometry={hull}>
          <meshBasicMaterial color={line} side={BackSide} />
        </mesh>
      )}
    </group>
  );
}

function currentPawn() {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${PAWN_PATH}"/></svg>`);
  const geometry = new ExtrudeGeometry(
    paths.flatMap((path) => path.toShapes()),
    { depth: 6, bevelEnabled: false },
  );
  geometry.translate(-22.5, -24.25, 0);
  geometry.scale(0.04, 0.04, 0.04);
  return geometry;
}

/** A hexagonal pencil along +x: hex shaft, painted band, faceted wood cone and a graphite point. */
export function Pencil({ palette, position, rotation }: { palette: Palette; position: [number, number, number]; rotation?: [number, number, number] }) {
  const parts = useMemo(() => {
    const r = 0.07;
    const along = (g: BufferGeometry) => g.rotateZ(-Math.PI / 2);
    const shaft = along(new CylinderGeometry(r, r, 1.1, 6)).translate(0, 0, 0);
    const band = along(new CylinderGeometry(r * 1.06, r * 1.06, 0.14, 6)).translate(-0.4, 0, 0);
    const ferrule = along(new CylinderGeometry(r * 1.06, r * 1.06, 0.1, 6)).translate(-0.58, 0, 0);
    const wood = along(new ConeGeometry(r, 0.2, 6)).translate(0.65, 0, 0);
    const lead = along(new ConeGeometry(r * 0.3, 0.07, 6)).translate(0.795, 0, 0);
    return { shaft, band, ferrule, wood, lead };
  }, []);
  const common = { line: palette.line, outline: "edges" as const };
  return (
    <group position={position} rotation={rotation}>
      <Turned {...common} geometry={parts.shaft} colour={palette.sheet} />
      <Turned {...common} geometry={parts.band} colour={palette.red} />
      <Turned {...common} geometry={parts.ferrule} colour={palette.line} />
      <Turned {...common} geometry={parts.wood} colour={palette.sheetShade} />
      <Turned {...common} geometry={parts.lead} colour={palette.line} />
    </group>
  );
}

/** A closed book: two boards, a spine, an inset page block with ruled page edges and a ribbon. */
export function Book({ palette, position, rotation }: { palette: Palette; position: [number, number, number]; rotation?: [number, number, number] }) {
  const [w, h, d] = [1.0, 0.3, 0.74];
  const board = 0.03;
  const spine = 0.05;
  const lines = useMemo(() => {
    const pageH = h - 2 * board;
    const count = 9;
    const points: number[] = [];
    const left = -w / 2 + spine;
    const front = d / 2 - 0.03;
    const right = w / 2 - 0.03;
    for (let i = 1; i < count; i++) {
      const y = -pageH / 2 + (pageH * i) / count;
      points.push(left, y, front + 0.001, right, y, front + 0.001);
      points.push(right + 0.001, y, front, right + 0.001, y, -d / 2 + 0.03);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
    return geometry;
  }, [w, h, d]);
  const common = { line: palette.line, receive: true };
  return (
    <group position={position} rotation={rotation}>
      <Block {...common} size={[w, board, d]} colour={palette.red} position={[0, -h / 2 + board / 2, 0]} />
      <Block {...common} size={[w, board, d]} colour={palette.red} position={[0, h / 2 - board / 2, 0]} />
      <Block {...common} size={[spine, h, d]} colour={palette.red} position={[-w / 2 + spine / 2, 0, 0]} />
      <Block {...common} size={[w - spine - 0.03, h - 2 * board, d - 0.06]} colour={palette.sheet} position={[(spine - 0.03) / 2, 0, 0]} />
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
    </group>
  );
}

const COLUMNS = [-3.4, -1.15, 1.1, 3.35] as const;
const ROWS = [-1.7, -0.55, 0.6, 1.75] as const;

function Scene({ palette }: { palette: Palette }) {
  const current = useMemo(() => currentPawn(), []);
  const pawn = useMemo(() => turned(PAWN_PROFILE), []);
  const bishop = useMemo(() => turned(BISHOP_PROFILE), []);
  const pencil = useMemo(() => new CylinderGeometry(0.07, 0.07, 1.3, 6).rotateZ(Math.PI / 2), []);
  const common = { colour: palette.sheet, line: palette.line };
  const outlines: Outline[] = ["edges", "hull", "both"];
  return (
    <>
      <DeskBase palette={palette} />
      <Solid {...common} geometry={current} position={[COLUMNS[0], 0.1, ROWS[0]]} rotation={[-Math.PI / 2, 0, 0]} />
      {outlines.map((outline, i) => (
        <Turned key={`pawn-${outline}`} {...common} geometry={pawn} outline={outline} position={[COLUMNS[i + 1], 0, ROWS[0]]} />
      ))}
      {outlines.map((outline, i) => (
        <Turned key={`bishop-${outline}`} {...common} geometry={bishop} outline={outline} position={[COLUMNS[i + 1], 0, ROWS[1]]} />
      ))}
      <Solid line={palette.line} colour={palette.red} geometry={pencil} position={[COLUMNS[0], 0.07, ROWS[2]]} rotation={[0, 0.4, 0]} />
      <Pencil palette={palette} position={[COLUMNS[3] - 0.3, 0.07, ROWS[2]]} rotation={[0, 0.4, 0]} />
      <Block line={palette.line} colour={palette.book} size={[0.9, 0.22, 0.7]} position={[COLUMNS[0], 0.11, ROWS[3]]} rotation={[0, 0.3, 0]} />
      <Book palette={palette} position={[COLUMNS[3] - 0.3, 0.15, ROWS[3]]} rotation={[0, 0.3, 0]} />
    </>
  );
}

/** Current props (left) beside the modelled ones, with three outline methods on the turned pieces. */
export function PropsCompare() {
  const palette = usePalette();
  return (
    <div className="flex flex-col gap-2" data-dev="props">
      <p className="text-sm">
        Columns, left to right: current prop; lathe with crease edges only; lathe with inverted hull only; lathe with hull and crease edges. Rows: pawn, bishop, pencil, book.
      </p>
      <div className="relative h-[640px] w-full overflow-hidden border-2 border-border">
        {palette && (
          <SpikeCanvas frame={{ width: 10.4, height: 6.6 }} aria-label="Current props beside modelled props">
            <Scene palette={palette} />
          </SpikeCanvas>
        )}
      </div>
    </div>
  );
}
