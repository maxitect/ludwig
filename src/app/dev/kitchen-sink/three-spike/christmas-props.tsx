"use client";

import { useEffect, useMemo } from "react";
import {
  BackSide,
  BufferAttribute,
  type BufferGeometry,
  type CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Faces } from "@/components/desk/desk-scene/sheet-art";
import type { Palette } from "@/components/three/palette";
import { hullGeometry, Inked, OUTLINE_PX, paperRamp, turnedRamp, useDisposeAll } from "@/components/three/props";
import { useZoom } from "@/components/three/zoom";

type At = [number, number, number];

export type TrailState = "teaser" | "open" | "part" | "closed";

/** What each state shows: steps released, steps solved, and the cover's line. */
export const TRAIL_STATES: Record<TrailState, { released: number; solved: number; line: string }> = {
  teaser: { released: 0, solved: 0, line: "FIRST CLUE 20 DECEMBER" },
  open: { released: 3, solved: 0, line: "3 OF 7 CLUES ARE IN" },
  part: { released: 5, solved: 3, line: "3 OF 7 SOLVED" },
  closed: { released: 7, solved: 7, line: "" },
};

/** The file's height on the desk with `solved` steps' papers in it. */
export const fileHeight = (solved: number) => 2 * TRAIL_FILE.board + 0.002 + TRAIL_FILE.paper * solved;

/** The trail's file, in metres: a manila wallet a little larger than the drawer folders, tied with red string. */
export const TRAIL_FILE = { width: 0.32, depth: 0.24, board: 0.0014, paper: 0.0011, cord: 0.0014 } as const;

const loadFace = (weight: number, size: number, families: string) =>
  document.fonts.load(`${weight} ${size}px ${families.split(",")[0]}`).catch(() => []);

/**
 * The trail file's cover, 2 px to the millimetre: a typed hotel label with the case's name set large enough to read on
 * the easel, seven ruled boxes (a red tick for a solved step, a ruled diagonal for one not yet out), the state's line,
 * and the red CLOSED stamp once the accusation holds.
 */
export async function drawTrailCover(palette: Palette, faces: Faces, state: TrailState) {
  const [width, height] = [640, 480];
  await Promise.all([loadFace(700, 78, faces.display), loadFace(500, 24, faces.sans)]);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d context");
  const ink = palette.line.getStyle();
  const red = palette.red.getStyle();
  const paper = palette.sheet.getStyle();
  c.fillStyle = palette.sheetShade.getStyle();
  c.fillRect(0, 0, width, height);
  const label = { x: 40, y: 40, w: 560, h: 400 };
  c.fillStyle = paper;
  c.fillRect(label.x, label.y, label.w, label.h);
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.strokeRect(label.x, label.y, label.w, label.h);
  c.fillStyle = ink;
  c.textBaseline = "top";
  c.font = `500 24px ${faces.sans}`;
  c.fillText("HOLLIN MOOR HOTEL  ·  ROOM 12", label.x + 26, label.y + 22);
  c.fillRect(label.x + 26, label.y + 58, label.w - 52, 3);
  let size = 78;
  c.font = `700 ${size}px ${faces.display}`;
  while (c.measureText("THE SNOWED-IN").width > label.w - 52) {
    size -= 2;
    c.font = `700 ${size}px ${faces.display}`;
  }
  c.fillText("THE SNOWED-IN", label.x + 26, label.y + 82);
  c.fillText("CASE", label.x + 26, label.y + 82 + size * 1.02);

  const { released, solved, line } = TRAIL_STATES[state];
  const box = 50;
  const gap = airGap(label.w - 52, box);
  const top = label.y + 262;
  c.lineWidth = 3;
  for (let step = 0; step < 7; step++) {
    const x = label.x + 26 + step * (box + gap);
    c.strokeStyle = ink;
    c.strokeRect(x, top, box, box);
    c.fillStyle = ink;
    c.font = `500 18px ${faces.sans}`;
    c.fillText(String(step + 1), x + 4, top + 3);
    if (step >= released) {
      c.beginPath();
      c.moveTo(x, top + box);
      c.lineTo(x + box, top);
      c.stroke();
    } else if (step < solved) {
      c.save();
      c.strokeStyle = red;
      c.lineWidth = 8;
      c.lineCap = "square";
      c.beginPath();
      c.moveTo(x + 12, top + 28);
      c.lineTo(x + 22, top + 40);
      c.lineTo(x + 42, top + 12);
      c.stroke();
      c.restore();
    }
  }
  c.fillStyle = ink;
  c.font = `700 32px ${faces.display}`;
  c.fillText(line, label.x + 26, top + box + 26);

  if (state === "closed") {
    c.save();
    c.translate(452, 408);
    c.rotate(-0.12);
    c.scale(0.8, 0.8);
    c.strokeStyle = red;
    c.lineWidth = 7;
    c.strokeRect(-130, -44, 260, 88);
    c.lineWidth = 2;
    c.strokeRect(-119, -33, 238, 66);
    c.fillStyle = red;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 52px ${faces.display}`;
    c.fillText("CLOSED", 0, 4);
    c.restore();
  }
  return canvas;
}

const airGap = (span: number, box: number) => (span - 7 * box) / 6;

/** A parcel's tag: paper, ruled, with the one word written on it. */
export async function drawTag(palette: Palette, faces: Faces) {
  const [width, height] = [160, 96];
  await loadFace(700, 40, faces.display);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d context");
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, width, height);
  c.strokeStyle = palette.line.getStyle();
  c.lineWidth = 4;
  c.strokeRect(2, 2, width - 4, height - 4);
  c.fillStyle = palette.line.getStyle();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 40px ${faces.display}`;
  c.fillText("JOHN", width / 2 + 10, height / 2 + 3);
  c.beginPath();
  c.arc(22, height / 2, 7, 0, Math.PI * 2);
  c.stroke();
  return canvas;
}

/** A straight length of cord from `a` to `b`: red, unlined (at 1.4 mm a hull would outweigh the cord). */
function cordBetween(a: At, b: At, radius: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  const geometry = new CylinderGeometry(radius, radius, length, 8, 1);
  geometry.translate(0, length / 2, 0);
  geometry.rotateX(Math.PI / 2);
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.asin(dy / length);
  geometry.rotateX(pitch);
  geometry.rotateY(yaw);
  geometry.translate(...a);
  return geometry;
}

/**
 * Red cord tied round a box `w x h x d` standing on y = 0: once each way across the top and down the four sides, with
 * a flat bow at the crossing (`at`, on the top, in the box's x and z).
 */
function Tied({ palette, w, h, d, at = [0, 0], bow = 1 }: { palette: Palette; w: number; h: number; d: number; at?: [number, number]; bow?: number }) {
  const r = TRAIL_FILE.cord;
  const parts = useMemo(() => {
    const [cx, cz] = at;
    const lift = h + r;
    const out = r * 0.9;
    const pieces = [
      cordBetween([-w / 2 - out, lift, cz], [w / 2 + out, lift, cz], r),
      cordBetween([cx, lift, -d / 2 - out], [cx, lift, d / 2 + out], r),
      cordBetween([-w / 2 - out, 0, cz], [-w / 2 - out, lift, cz], r),
      cordBetween([w / 2 + out, 0, cz], [w / 2 + out, lift, cz], r),
      cordBetween([cx, 0, -d / 2 - out], [cx, lift, -d / 2 - out], r),
      cordBetween([cx, 0, d / 2 + out], [cx, lift, d / 2 + out], r),
    ];
    const loop = (turn: number) => {
      const geometry = new TorusGeometry(0.014 * bow, r, 6, 24);
      geometry.scale(1, 0.55, 1);
      geometry.rotateX(Math.PI / 2);
      geometry.translate(0.013 * bow, 0, 0);
      geometry.rotateY(turn);
      geometry.translate(cx, lift + r, cz);
      return geometry;
    };
    const tail = (turn: number) => {
      const geometry = cordBetween([0, 0, 0], [0.03 * bow, 0, 0], r);
      geometry.rotateY(turn);
      geometry.translate(cx, lift + r * 0.5, cz);
      return geometry;
    };
    return {
      ...Object.fromEntries(pieces.map((piece, index) => [`run${index}`, piece])),
      left: loop(Math.PI * 0.92),
      right: loop(Math.PI * 0.08),
      tailA: tail(Math.PI * 0.66),
      tailB: tail(Math.PI * 0.3),
      knot: new SphereGeometry(r * 2.2, 10, 8).translate(cx, lift + r, cz),
    };
  }, [w, h, d, at, r, bow]);
  useDisposeAll(parts);
  return (
    <>
      {Object.entries(parts).map(([key, geometry]) => (
        <mesh key={key} geometry={geometry} castShadow={false}>
          <meshToonMaterial color={palette.red} gradientMap={turnedRamp()} />
        </mesh>
      ))}
    </>
  );
}

/**
 * The Snowed-In Case's file: a manila wallet lying flat, its papers thickening with every step solved, tied with red
 * cord until the case is closed.
 */
export function TrailFile({ palette, cover, solved, closed, position, rotation }: { palette: Palette; cover?: CanvasTexture; solved: number; closed: boolean; position: At; rotation?: At }) {
  const { width: w, depth: d, board } = TRAIL_FILE;
  const papers = fileHeight(solved) - 2 * board;
  const height = fileHeight(solved);
  const parts = useMemo(
    () => ({
      back: new RoundedBoxGeometry(w, board, d, 1, 0.0005),
      papers: new RoundedBoxGeometry(w - 0.014, papers, d - 0.01, 1, 0.0006),
      front: new RoundedBoxGeometry(w - 0.004, board, d - 0.002, 1, 0.0005),
    }),
    [w, d, board, papers],
  );
  useDisposeAll(parts);
  return (
    <group position={position} rotation={rotation}>
      <Inked geometry={parts.back} colour={palette.sheetShade} line={palette.line} outline="both" floor={0} ramp={paperRamp()} position={[0, board / 2, 0]} />
      <Inked geometry={parts.papers} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} position={[0.005, board + papers / 2, 0.003]} />
      <Inked geometry={parts.front} colour={palette.sheetShade} line={palette.line} outline="both" ramp={paperRamp()} position={[-0.002, board + papers + board / 2, 0]} />
      {cover && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.002, height + 0.0003, 0]} receiveShadow>
          <planeGeometry args={[w - 0.004, d - 0.002]} />
          <meshToonMaterial map={cover} gradientMap={paperRamp()} />
        </mesh>
      )}
      {!closed && <Tied palette={palette} w={w} h={height} d={d} at={[w * 0.4, d * 0.4]} />}
    </group>
  );
}

/** A holly leaf's outline, `length` long along +x from its stalk at the origin: four prickles a side. */
function hollyLeaf(length: number) {
  const half = length * 0.24;
  const shape = new Shape();
  shape.moveTo(0, 0);
  const points = 9;
  const edge = (side: 1 | -1) => {
    for (let i = 1; i <= points; i++) {
      const t = i / (points + 1);
      const swell = Math.sin(Math.PI * t) * half;
      const inset = i % 2 === 0 ? 0.55 : 1.08;
      const x = length * t;
      const y = side * swell * inset;
      shape.lineTo(x, y);
    }
  };
  edge(1);
  shape.lineTo(length, 0);
  const back: [number, number][] = [];
  for (let i = points; i >= 1; i--) {
    const t = i / (points + 1);
    const swell = Math.sin(Math.PI * t) * half;
    const inset = i % 2 === 0 ? 0.55 : 1.08;
    back.push([length * t, -swell * inset]);
  }
  back.forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, { depth: 0.0009, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/**
 * A sprig of holly lying flat: three leaves in ink (an engraving's leaf, not a painted green) and a cluster of three
 * berries in the one red.
 */
export function Holly({ palette, position, rotation, size = 1 }: { palette: Palette; position: At; rotation?: At; size?: number }) {
  const parts = useMemo(
    () => ({
      leaf: hollyLeaf(0.05 * size),
      small: hollyLeaf(0.04 * size),
      berry: new SphereGeometry(0.0055 * size, 14, 10),
    }),
    [size],
  );
  useDisposeAll(parts);
  const leaves: { geometry: "leaf" | "small"; turn: number; tilt: number }[] = [
    { geometry: "leaf", turn: 0.2, tilt: 0.06 },
    { geometry: "leaf", turn: Math.PI - 0.3, tilt: -0.05 },
    { geometry: "small", turn: -1.25, tilt: 0.08 },
  ];
  const berries: At[] = [
    [0.004, 0.006, -0.003],
    [-0.006, 0.006, 0.002],
    [0.003, 0.0065, 0.008],
  ];
  return (
    <group position={position} rotation={rotation}>
      {leaves.map((leaf, index) => (
        <group key={index} rotation={[leaf.tilt, leaf.turn, 0]} position={[0, 0.001 + index * 0.0006, 0]}>
          <Inked geometry={parts[leaf.geometry]} colour={palette.line} line={palette.sheetShade} outline="edges" receive={false} />
        </group>
      ))}
      {berries.map((at, index) => (
        <Inked key={index} geometry={parts.berry} colour={palette.red} line={palette.line} outline="hull" receive={false} position={[at[0] * size, at[1] * size, at[2] * size]} />
      ))}
    </group>
  );
}

/**
 * Wrapping paper cut from a crossword page: paper, a ruled grid and the black squares of a symmetric pattern. One tile
 * is `GRID_CELLS` cells; `boxUV` lays it on a box at `TILE` metres so every face has the same cell.
 */
const GRID_CELLS = 13;
const TILE = 0.22;
export function drawWrapping(palette: Palette) {
  const size = 600;
  const cell = size / GRID_CELLS;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d context");
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, size, size);
  c.fillStyle = palette.line.getStyle();
  for (let row = 0; row < GRID_CELLS; row++)
    for (let col = 0; col < GRID_CELLS; col++) {
      const [r, k] = [Math.min(row, GRID_CELLS - 1 - row), Math.min(col, GRID_CELLS - 1 - col)];
      const noise = Math.abs(Math.sin(r * 12.9898 + k * 78.233) * 43758.5453) % 1;
      if ((r % 2 === 1 && k % 2 === 1) || noise > 0.93) c.fillRect(col * cell, row * cell, cell, cell);
    }
  c.strokeStyle = palette.line.getStyle();
  c.lineWidth = 3;
  for (let i = 0; i <= GRID_CELLS; i++) {
    c.beginPath();
    c.moveTo(i * cell, 0);
    c.lineTo(i * cell, size);
    c.moveTo(0, i * cell);
    c.lineTo(size, i * cell);
    c.stroke();
  }
  return canvas;
}

/** Box-projected UVs from position, `TILE` metres to a tile, so a wrapped box's cells are square on every face. */
function boxUV(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx >= nz ? [z, y] : [x, y];
    uv.set([u / TILE + 0.5, v / TILE + 0.5], i * 2);
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  return geometry;
}

/** A parcel wrapped in a crossword page, tied with red cord, standing on y = 0. */
export function Parcel({ palette, size, wrapping, tag, position, rotation, knot = [0, 0] }: { palette: Palette; size: At; wrapping?: CanvasTexture; tag?: CanvasTexture; position: At; rotation?: At; knot?: [number, number] }) {
  const [w, h, d] = size;
  const box = useMemo(() => ({ box: boxUV(new RoundedBoxGeometry(w, h, d, 2, 0.003)) }), [w, h, d]);
  useDisposeAll(box);
  const thickness = OUTLINE_PX / useZoom();
  const hull = useMemo(() => hullGeometry(box.box, thickness, -h / 2), [box, thickness, h]);
  useEffect(() => () => hull.dispose(), [hull]);
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, h / 2, 0]}>
        <mesh geometry={box.box} castShadow receiveShadow>
          <meshToonMaterial color={palette.sheet} map={wrapping} gradientMap={paperRamp()} />
        </mesh>
        <mesh geometry={hull}>
          <meshBasicMaterial color={palette.line} side={BackSide} />
        </mesh>
      </group>
      <Tied palette={palette} w={w} h={h} d={d} at={knot} bow={1.3} />
      {tag && (
        <mesh rotation={[-Math.PI / 2, 0, -0.5]} position={[knot[0] + 0.035, h + 0.004, knot[1] + 0.03]}>
          <planeGeometry args={[0.05, 0.03]} />
          <meshToonMaterial map={tag} gradientMap={paperRamp()} />
        </mesh>
      )}
    </group>
  );
}
