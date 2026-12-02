"use client";

import { useEffect, useMemo } from "react";
import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix3,
  NearestFilter,
  RedFormat,
  SplineCurve,
  Vector2,
  Vector3,
} from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { PAWN_PATH } from "@/puzzles/_shared/chess-board/piece-paths";
import { Block, Solid, toonGradient } from "@/components/three/solid";
import type { Palette } from "@/components/three/palette";
import { usePalette } from "@/components/three/use-palette";
import { DeskBase, SpikeCanvas, useZoom } from "./scene-kit";

type Pair = readonly [x: number, y: number];

const points = (pairs: readonly Pair[]) => pairs.map(([x, y]) => new Vector2(x, y));

const arc = (cx: number, cy: number, r: number, from: number, to: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return new Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a));
  });

/** A smooth curve through the given points, for the concave stem and the mitre: straight tapers read as cones. */
const sweep = (pairs: readonly Pair[], steps: number) => new SplineCurve(points(pairs)).getPoints(steps);

/** The Staunton foot both pieces stand on: a rounded rim, a step and a bead. */
const FOOT = [
  new Vector2(0, 0),
  ...arc(0.29, 0.04, 0.04, -90, 90, 8),
  new Vector2(0.25, 0.085),
  ...arc(0.245, 0.115, 0.03, -90, 90, 6),
];

const collar = (y: number) => [...arc(0.19, y + 0.02, 0.02, -90, 90, 6), new Vector2(0.11, y + 0.06)];

export const PAWN_PROFILE = [
  ...FOOT,
  ...sweep([[0.21, 0.15], [0.15, 0.2], [0.115, 0.28], [0.095, 0.37], [0.088, 0.45]], 14),
  ...collar(0.465),
  ...arc(0, 0.68, 0.17, -50, 90, 16),
];

const MITRE = sweep([[0.1, 0.75], [0.15, 0.8], [0.185, 0.89], [0.17, 1], [0.115, 1.1], [0.045, 1.16]], 24);

export const BISHOP_PROFILE = [
  ...FOOT,
  ...sweep([[0.21, 0.15], [0.14, 0.22], [0.105, 0.34], [0.09, 0.5], [0.085, 0.62]], 16),
  ...collar(0.635),
  ...arc(0.11, 0.72, 0.025, -90, 90, 6),
  ...MITRE,
  ...arc(0, 1.21, 0.055, -50, 90, 8),
];

/** A profile turned about the y axis; `segments` is high enough that facets never show in the silhouette. */
export const turned = (profile: Vector2[], segments = 48) => new LatheGeometry(profile, segments);

/**
 * The bishop's cut: a ribbon lying on the mitre where a tilted plane meets it, since a lathe cannot carve one.
 * `facing` is the angle about y the cut faces; the ribbon spans 70 degrees either side of it.
 */
export function mitreSlit(facing: number, { height = 0.99, slope = 0.85, width = 0.022, lift = 0.004 } = {}) {
  const radiusAt = (plane: number, across: number) => {
    for (let i = 1; i < MITRE.length; i++) {
      const [a, b] = [MITRE[i - 1], MITRE[i]];
      const [fa, fb] = [a.y - plane - slope * a.x * across, b.y - plane - slope * b.x * across];
      if (fa <= 0 && fb > 0) return a.clone().lerp(b, fa / (fa - fb));
    }
    return MITRE[MITRE.length - 1];
  };
  const steps = 20;
  const span = (70 * Math.PI) / 180;
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const offset = -span + (2 * span * i) / steps;
    for (const edge of [-width / 2, width / 2]) {
      const at = radiusAt(height + edge, Math.sin(offset));
      position.push((at.x + lift) * Math.sin(facing + offset), at.y, (at.x + lift) * Math.cos(facing + offset));
    }
    if (i > 0) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setIndex(index);
  return geometry;
}

/**
 * An inverted-hull outline: a copy grown by `thickness` and drawn back faces only, so the visible rim of the solid is a
 * line of constant width from any angle. Every corner moves to where its faces meet once each has moved out by
 * `thickness` (a mitre), so a box keeps closed corners and a lathe keeps a smooth rim. Sharp points are clamped.
 * `floor` is the local height the solid stands on: the hull stops just above it, or the desk would hide the line
 * along the foot.
 */
export function hullGeometry(source: BufferGeometry, thickness: number, floor?: number) {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const key = (i: number) =>
    `${Math.round(position.getX(i) * 1e4)},${Math.round(position.getY(i) * 1e4)},${Math.round(position.getZ(i) * 1e4)}`;
  const faces = new Map<string, Vector3[]>();
  for (let i = 0; i < position.count; i++) {
    const n = new Vector3().fromBufferAttribute(normal, i);
    if (n.lengthSq() < 0.5) continue;
    const seen = faces.get(key(i)) ?? [];
    if (!seen.some((other) => other.dot(n) > 0.999)) seen.push(n);
    faces.set(key(i), seen);
  }
  const moves = new Map<string, Vector3>();
  for (const [corner, normals] of faces) {
    const m = [0.01, 0, 0, 0, 0.01, 0, 0, 0, 0.01];
    const sum = new Vector3();
    for (const n of normals) {
      const v = n.toArray();
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[r * 3 + c] += v[r] * v[c];
      sum.add(n);
    }
    const move = sum.multiplyScalar(thickness).applyMatrix3(new Matrix3().fromArray(m).invert());
    moves.set(corner, move.clampLength(0, thickness * 2.5));
  }
  const next = new Float32Array(position.count * 3);
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const move = moves.get(key(i));
    if (move) p.add(move);
    if (floor !== undefined) p.y = Math.max(p.y, floor + 0.002);
    next.set([p.x, p.y, p.z], i * 3);
  }
  geometry.setAttribute("position", new BufferAttribute(next, 3));
  return geometry;
}

let turnedGradient: DataTexture | null = null;

/** A deeper ramp for turned pieces: under the Desk's ambient light the shared ramp's three bands read as one on a curved solid. */
function turnedRamp() {
  if (!turnedGradient) {
    turnedGradient = new DataTexture(new Uint8Array([40, 150, 255]), 3, 1, RedFormat);
    turnedGradient.minFilter = NearestFilter;
    turnedGradient.magFilter = NearestFilter;
    turnedGradient.needsUpdate = true;
  }
  return turnedGradient;
}

/** The silhouette line's width on screen, the house 2 px border; creases inside it stay hairlines. */
export const OUTLINE_PX = 2;

export type Outline = "edges" | "hull" | "both";

type PartProps = {
  geometry: BufferGeometry;
  colour: Palette["sheet"];
  line: Palette["line"];
  outline?: Outline;
  receive?: boolean;
  floor?: number;
  ramp?: DataTexture;
  position?: [number, number, number];
  rotation?: [number, number, number];
};

/** A toon solid with a chosen outline: crease edges (`EdgesGeometry`), an inverted-hull silhouette, or both. */
export function Inked({ geometry, colour, line, outline = "both", receive = true, floor, ramp = toonGradient(), ...group }: PartProps) {
  const thickness = OUTLINE_PX / useZoom();
  const hull = useMemo(
    () => (outline === "edges" ? null : hullGeometry(geometry, thickness, floor)),
    [geometry, outline, thickness, floor],
  );
  useEffect(() => () => hull?.dispose(), [hull]);
  return (
    <group {...group}>
      <mesh geometry={geometry} castShadow receiveShadow={receive}>
        <meshToonMaterial color={colour} gradientMap={ramp} />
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

type Placed = { palette: Palette; position: [number, number, number]; rotation?: [number, number, number] };

export function Pawn({ palette, outline, ...group }: Placed & { outline?: Outline }) {
  const geometry = useMemo(() => turned(PAWN_PROFILE), []);
  return <Inked geometry={geometry} colour={palette.sheet} line={palette.line} outline={outline} receive={false} floor={0} ramp={turnedRamp()} {...group} />;
}

/** `facing` turns the mitre's cut about y; the default faces the Desk camera. */
export function Bishop({ palette, outline, facing = Math.PI / 4, ...group }: Placed & { outline?: Outline; facing?: number }) {
  const geometry = useMemo(() => turned(BISHOP_PROFILE), []);
  const slit = useMemo(() => mitreSlit(facing), [facing]);
  return (
    <group {...group}>
      <Inked geometry={geometry} colour={palette.sheet} line={palette.line} outline={outline} receive={false} floor={0} ramp={turnedRamp()} />
      {outline !== "edges" && (
        <mesh geometry={slit}>
          <meshBasicMaterial color={palette.line} side={DoubleSide} />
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

const PENCIL = { radius: 0.07, rest: 0.07 * 1.06 * Math.cos(Math.PI / 6) } as const;

/** A hexagonal pencil along +x lying on a flat: dipped end, painted band, hex shaft, cut wood and a graphite point. */
export function Pencil({ palette, position, rotation }: Placed) {
  const parts = useMemo(() => {
    const r = PENCIL.radius;
    const along = (g: BufferGeometry, x: number) => g.rotateZ(-Math.PI / 2).translate(x, 0, 0);
    return {
      shaft: along(new CylinderGeometry(r, r, 1.1, 6), 0),
      band: along(new CylinderGeometry(r * 1.06, r * 1.06, 0.14, 6), -0.4),
      dip: along(new CylinderGeometry(r * 1.06, r * 1.06, 0.1, 6), -0.58),
      wood: along(new CylinderGeometry(r * 0.32, r, 0.2, 6), 0.65),
      lead: along(new ConeGeometry(r * 0.32, 0.09, 6), 0.795),
    };
  }, []);
  const common = { line: palette.line, receive: false, floor: -PENCIL.rest };
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, PENCIL.rest, 0]}>
        <Inked {...common} geometry={parts.shaft} colour={palette.sheet} />
        <Inked {...common} geometry={parts.band} colour={palette.red} />
        <Inked {...common} geometry={parts.dip} colour={palette.line} />
        <Inked {...common} geometry={parts.wood} colour={palette.sheetShade} />
        <Inked {...common} geometry={parts.lead} colour={palette.line} />
      </group>
    </group>
  );
}

const BOOK = { width: 1, height: 0.28, depth: 0.74, board: 0.03, spine: 0.05, inset: 0.03, pages: 6 } as const;

/** A closed book lying on its back cover: two boards, a spine down the long edge, an inset page block with ruled page edges and a paper label. */
export function Book({ palette, position, rotation }: Placed) {
  const { width: w, height: h, depth: d, board, spine, inset, pages } = BOOK;
  const parts = useMemo(() => {
    const pageH = h - 2 * board;
    const front = d / 2 - inset;
    const right = w / 2 - inset;
    const ruled: number[] = [];
    for (let i = 1; i < pages; i++) {
      const y = -pageH / 2 + (pageH * i) / pages;
      ruled.push(-right, y, front + 0.001, right, y, front + 0.001);
      ruled.push(right + 0.001, y, front, right + 0.001, y, -d / 2 + spine);
    }
    const lines = new BufferGeometry();
    lines.setAttribute("position", new BufferAttribute(new Float32Array(ruled), 3));
    return {
      lines,
      cover: new BoxGeometry(w, board, d),
      back: new BoxGeometry(w, h, spine),
      block: new BoxGeometry(w - 2 * inset, pageH, d - spine - inset),
      label: new BoxGeometry(w * 0.5, 0.006, d * 0.26),
    };
  }, [w, h, d, board, spine, inset, pages]);
  const common = { line: palette.line };
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, h / 2, 0]}>
        <Inked {...common} geometry={parts.cover} colour={palette.red} floor={-board / 2} position={[0, -h / 2 + board / 2, 0]} />
        <Inked {...common} geometry={parts.cover} colour={palette.red} position={[0, h / 2 - board / 2, 0]} />
        <Inked {...common} geometry={parts.back} colour={palette.red} floor={-h / 2} position={[0, 0, -d / 2 + spine / 2]} />
        <Inked {...common} geometry={parts.block} colour={palette.sheet} outline="edges" position={[0, 0, (spine - inset) / 2]} />
        <Inked {...common} geometry={parts.label} colour={palette.sheet} outline="edges" position={[0, h / 2 + 0.003, 0.04]} />
        <lineSegments geometry={parts.lines}>
          <lineBasicMaterial color={palette.line} />
        </lineSegments>
      </group>
    </group>
  );
}

const COLUMNS = [-3.4, -1.15, 1.1, 3.35] as const;
const ROWS = [-1.7, -0.55, 0.6, 1.75] as const;

function Scene({ palette }: { palette: Palette }) {
  const current = useMemo(() => currentPawn(), []);
  const pencil = useMemo(() => new CylinderGeometry(0.07, 0.07, 1.3, 6).rotateZ(Math.PI / 2), []);
  const common = { colour: palette.sheet, line: palette.line };
  const outlines: Outline[] = ["edges", "hull", "both"];
  return (
    <>
      <DeskBase palette={palette} />
      <Solid {...common} geometry={current} position={[COLUMNS[0], 0.1, ROWS[0]]} rotation={[-Math.PI / 2, 0, 0]} />
      {outlines.map((outline, i) => (
        <Pawn key={`pawn-${outline}`} palette={palette} outline={outline} position={[COLUMNS[i + 1], 0, ROWS[0]]} />
      ))}
      {outlines.map((outline, i) => (
        <Bishop key={`bishop-${outline}`} palette={palette} outline={outline} position={[COLUMNS[i + 1], 0, ROWS[1]]} />
      ))}
      <Solid line={palette.line} colour={palette.red} geometry={pencil} position={[COLUMNS[0], 0.07, ROWS[2]]} rotation={[0, 0.4, 0]} />
      <Pencil palette={palette} position={[COLUMNS[3] - 0.3, 0, ROWS[2]]} rotation={[0, 0.4, 0]} />
      <Block line={palette.line} colour={palette.book} size={[0.9, 0.22, 0.7]} position={[COLUMNS[0], 0.11, ROWS[3]]} rotation={[0, 0.3, 0]} />
      <Book palette={palette} position={[COLUMNS[3] - 0.3, 0, ROWS[3]]} rotation={[0, 0.3, 0]} />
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
