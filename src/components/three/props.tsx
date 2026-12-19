"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  type Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  LatheGeometry,
  Matrix3,
  NearestFilter,
  RedFormat,
  SplineCurve,
  Vector2,
  Vector3,
} from "three";
import type { Palette } from "./palette";
import { edgesOf } from "./shapes";
import { toonGradient } from "./solid";
import { useZoom, Zoom } from "./zoom";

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

const PAWN_PROFILE = [
  ...FOOT,
  ...sweep([[0.21, 0.15], [0.15, 0.2], [0.115, 0.28], [0.095, 0.37], [0.088, 0.45]], 14),
  ...collar(0.465),
  ...arc(0, 0.68, 0.17, -50, 90, 16),
];

const MITRE = sweep([[0.1, 0.75], [0.15, 0.8], [0.185, 0.89], [0.17, 1], [0.115, 1.1], [0.045, 1.16]], 24);

const BISHOP_PROFILE = [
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
function mitreSlit(facing: number, { height = 0.99, slope = 0.85, width = 0.022, lift = 0.004 } = {}) {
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
 * Per source geometry: its non-indexed positions and each vertex's mitred move for a hull 1 unit thick, kept while the
 * source's positions are unchanged (a geometry reshaped in place bumps its position attribute's version). A geometry
 * tagged with `userData.shape` (`roundedBox`) and never reshaped shares one entry with every copy of its shape.
 */
type HullBase = { version: number; position: Float32Array; unit: Float32Array };
const hullBases = new WeakMap<BufferGeometry, HullBase>();
const hullShapes = new Map<string, HullBase>();

const versionOf = (source: BufferGeometry) => {
  const from = source.getAttribute("position");
  return from instanceof BufferAttribute ? from.version : from.data.version;
};

/**
 * Numbers the distinct corners of a triangle soup: vertices whose positions round to the same tenth of a millimetre
 * (1e-4 of a unit) are one corner. An open-addressed table of the rounded integers, so no string is made per vertex.
 */
function weld(position: Float32Array) {
  const count = position.length / 3;
  const keys = new Int32Array(count * 3);
  for (let i = 0; i < keys.length; i++) keys[i] = Math.round(position[i] * 1e4);
  let size = 16;
  while (size < count * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const first = new Int32Array(count);
  const corner = new Int32Array(count);
  let corners = 0;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [keys[i * 3], keys[i * 3 + 1], keys[i * 3 + 2]];
    let slot = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1);
    for (;;) {
      const at = table[slot];
      if (at === -1) {
        table[slot] = corners;
        first[corners] = i;
        corner[i] = corners++;
        break;
      }
      const j = first[at] * 3;
      if (keys[j] === x && keys[j + 1] === y && keys[j + 2] === z) {
        corner[i] = at;
        break;
      }
      slot = (slot + 1) & (size - 1);
    }
  }
  return { corner, corners };
}

function hullBase(source: BufferGeometry): HullBase {
  const version = versionOf(source);
  const known = hullBases.get(source);
  if (known?.version === version) return known;
  const shape = version === 0 && typeof source.userData.shape === "string" ? (source.userData.shape as string) : null;
  const shared = shape ? hullShapes.get(shape) : undefined;
  if (shared) {
    hullBases.set(source, shared);
    return shared;
  }
  const base = source.index ? source.toNonIndexed() : source.clone();
  base.computeVertexNormals();
  const position = Float32Array.from(base.getAttribute("position").array);
  const normal = base.getAttribute("normal").array;
  base.dispose();
  const count = position.length / 3;
  const { corner, corners } = weld(position);
  /** Each corner's distinct face normals (as T214 solved them: a normal within 0.999 of one already seen is the same face). */
  const faces: number[][] = Array.from({ length: corners }, () => []);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]];
    if (x * x + y * y + z * z < 0.5) continue;
    const seen = faces[corner[i]];
    let same = false;
    for (let k = 0; k < seen.length && !same; k += 3) same = seen[k] * x + seen[k + 1] * y + seen[k + 2] * z > 0.999;
    if (!same) seen.push(x, y, z);
  }
  const m = new Matrix3();
  const sum = new Vector3();
  const moves = new Float32Array(corners * 3);
  faces.forEach((normals, at) => {
    if (!normals.length) return;
    const e = [0.01, 0, 0, 0, 0.01, 0, 0, 0, 0.01];
    sum.set(0, 0, 0);
    for (let k = 0; k < normals.length; k += 3) {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) e[r * 3 + c] += normals[k + r] * normals[k + c];
      sum.x += normals[k];
      sum.y += normals[k + 1];
      sum.z += normals[k + 2];
    }
    sum.applyMatrix3(m.fromArray(e).invert()).clampLength(0, 2.5).toArray(moves, at * 3);
  });
  const unit = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) unit.set(moves.subarray(corner[i] * 3, corner[i] * 3 + 3), i * 3);
  const made = { version, position, unit };
  hullBases.set(source, made);
  if (shape) hullShapes.set(shape, made);
  return made;
}

/**
 * An inverted-hull outline: a copy grown by `thickness` and drawn back faces only, so the visible rim of the solid is a
 * line of constant width from any angle. Every corner moves to where its faces meet once each has moved out by
 * `thickness` (a mitre), so a box keeps closed corners and a lathe keeps a smooth rim. Sharp points are clamped.
 * `floor` is the local height the solid stands on: the hull stops just above it, or the desk would hide the line
 * along the foot. The mitre is linear in `thickness`, so each source's moves are found once and a new zoom only
 * rescales them (T247: the easel's camera moves change the zoom, and rebuilding every hull cost whole frames). The
 * hull has positions only: it is drawn unlit in one colour. Given `into` (a hull of the same source), it is rewritten in
 * place, for a hull that follows a solid reshaped every frame.
 */
export function hullGeometry(source: BufferGeometry, thickness: number, floor?: number, into?: BufferGeometry) {
  const { position, unit } = hullBase(source);
  const reused = into?.getAttribute("position");
  const next = reused instanceof BufferAttribute && reused.array.length === position.length ? (reused.array as Float32Array) : new Float32Array(position.length);
  const lowest = floor === undefined ? -Infinity : floor + 0.002;
  for (let at = 0; at < position.length; at += 3) {
    next[at] = position[at] + unit[at] * thickness;
    next[at + 1] = Math.max(position[at + 1] + unit[at + 1] * thickness, lowest);
    next[at + 2] = position[at + 2] + unit[at + 2] * thickness;
  }
  if (into && reused instanceof BufferAttribute && reused.array === next) {
    reused.needsUpdate = true;
    into.computeBoundingSphere();
    return into;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(next, 3));
  return geometry;
}

type SharedHull = { geometry: BufferGeometry; users: number };
const sharedHulls = new Map<string, SharedHull>();

/**
 * `hullGeometry` for a part, freed when the part unmounts or the hull changes. The copies of one tagged shape
 * (`roundedBox`) at one width and floor share one hull, solved and uploaded once and freed with its last user (T291).
 */
export function useHull(source: BufferGeometry | null, thickness: number, floor?: number) {
  const shape = source?.userData.shape;
  const key = source && typeof shape === "string" && versionOf(source) === 0 ? `${shape}|${thickness}|${floor}` : null;
  const hull = useMemo(() => {
    if (!source) return null;
    if (!key) return hullGeometry(source, thickness, floor);
    let shared = sharedHulls.get(key);
    if (!shared) {
      shared = { geometry: hullGeometry(source, thickness, floor), users: 0 };
      sharedHulls.set(key, shared);
    }
    return shared.geometry;
  }, [source, key, thickness, floor]);
  useEffect(() => {
    if (!hull) return;
    const shared = key ? sharedHulls.get(key) : undefined;
    if (!key || shared?.geometry !== hull) return () => hull.dispose();
    shared.users += 1;
    return () => {
      shared.users -= 1;
      if (shared.users > 0) return;
      sharedHulls.delete(key);
      hull.dispose();
    };
  }, [hull, key]);
  return hull;
}

const ramps = new Map<string, DataTexture>();

function ramp(levels: readonly number[]) {
  const key = levels.join();
  let texture = ramps.get(key);
  if (!texture) {
    texture = new DataTexture(new Uint8Array(levels), levels.length, 1, RedFormat);
    texture.minFilter = NearestFilter;
    texture.magFilter = NearestFilter;
    texture.needsUpdate = true;
    ramps.set(key, texture);
  }
  return texture;
}

/** A deeper ramp for turned pieces: under the Desk's ambient light the shared ramp's three bands read as one on a curved solid. */
export const turnedRamp = () => ramp([40, 150, 255]);

/** A toon ramp for paper: three hard bands, all light enough that printed text stays readable in shadow. */
export const paperRamp = () => ramp([200, 228, 255]);

/** The silhouette line's width on screen, the house 2 px border; creases inside it stay hairlines. */
export const OUTLINE_PX = 2;

type Outline = "edges" | "hull" | "both";

type PartProps = {
  geometry: BufferGeometry;
  colour: Color;
  line: Color;
  outline?: Outline;
  receive?: boolean;
  cast?: boolean;
  floor?: number;
  ramp?: DataTexture;
  position?: [number, number, number];
  rotation?: [number, number, number];
};

/** A toon solid with a chosen outline: crease edges (`EdgesGeometry`), an inverted-hull silhouette, or both. */
export function Inked({ geometry, colour, line, outline = "both", receive = true, cast = true, floor, ramp = toonGradient(), ...group }: PartProps) {
  const hull = useHull(outline === "edges" ? null : geometry, OUTLINE_PX / useZoom(), floor);
  const edges = useMemo(() => (outline === "hull" ? null : edgesOf(geometry, 30)), [geometry, outline]);
  useEffect(() => () => edges?.dispose(), [edges]);
  return (
    <group {...group}>
      <mesh geometry={geometry} castShadow={cast} receiveShadow={receive}>
        <meshToonMaterial color={colour} gradientMap={ramp} />
      </mesh>
      {edges && (
        <lineSegments geometry={edges}>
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

/** Frees geometries a component built once, when it unmounts. */
export function useDisposeAll(geometries: Record<string, BufferGeometry>) {
  useEffect(() => () => Object.values(geometries).forEach((geometry) => geometry.dispose()), [geometries]);
}

export function Pawn({ palette, ...group }: Placed) {
  const geometry = useMemo(() => turned(PAWN_PROFILE), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <Inked geometry={geometry} colour={palette.sheet} line={palette.line} receive={false} floor={0} ramp={turnedRamp()} {...group} />;
}

/** `facing` turns the mitre's cut about y; 0 faces the frontal camera. */
export function Bishop({ palette, facing = 0, ...group }: Placed & { facing?: number }) {
  const geometry = useMemo(() => turned(BISHOP_PROFILE), []);
  const slit = useMemo(() => mitreSlit(facing), [facing]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => slit.dispose(), [slit]);
  return (
    <group {...group}>
      <Inked geometry={geometry} colour={palette.sheet} line={palette.line} receive={false} floor={0} ramp={turnedRamp()} />
      <mesh geometry={slit}>
        <meshBasicMaterial color={palette.line} side={DoubleSide} />
      </mesh>
    </group>
  );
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
  useDisposeAll(parts);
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

/**
 * A closed book lying on its back cover: two boards, a spine down the long (back) edge, an inset page block with
 * ruled page edges and a paper label. `label` is drawn on the label when given.
 */
export function Book({ palette, cover, label, position, rotation }: Placed & { cover: Color; label?: ReactNode }) {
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
      ruled.push(-right - 0.001, y, front, -right - 0.001, y, -d / 2 + spine);
    }
    const lines = new BufferGeometry();
    lines.setAttribute("position", new BufferAttribute(new Float32Array(ruled), 3));
    return {
      lines,
      cover: new BoxGeometry(w, board, d),
      back: new BoxGeometry(w, h, spine),
      block: new BoxGeometry(w - 2 * inset, pageH, d - spine - inset),
      label: new BoxGeometry(w * 0.56, 0.006, d * 0.3),
    };
  }, [w, h, d, board, spine, inset, pages]);
  useDisposeAll(parts);
  const common = { line: palette.line };
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, h / 2, 0]}>
        <Inked {...common} geometry={parts.cover} colour={cover} floor={-board / 2} position={[0, -h / 2 + board / 2, 0]} />
        <Inked {...common} geometry={parts.cover} colour={cover} position={[0, h / 2 - board / 2, 0]} />
        <Inked {...common} geometry={parts.back} colour={cover} floor={-h / 2} position={[0, 0, -d / 2 + spine / 2]} />
        <Inked {...common} geometry={parts.block} colour={palette.sheet} outline="edges" position={[0, 0, (spine - inset) / 2]} />
        <Inked {...common} geometry={parts.label} colour={palette.sheet} outline="edges" position={[0, h / 2 + 0.003, 0.04]} />
        {label && <group position={[0, h / 2 + 0.0065, 0.04]}>{label}</group>}
        <lineSegments geometry={parts.lines}>
          <lineBasicMaterial color={palette.line} />
        </lineSegments>
      </group>
    </group>
  );
}

/** Scales a prop built in its own units into the scene's, keeping its 2 px hull. */
export function Scaled({ by, position, rotation, children }: { by: number; position: [number, number, number]; rotation?: [number, number, number]; children: ReactNode }) {
  const zoom = useZoom();
  return (
    <Zoom value={zoom * by}>
      <group position={position} rotation={rotation} scale={by}>
        {children}
      </group>
    </Zoom>
  );
}
