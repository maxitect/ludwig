"use client";

import { type RefObject, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  ExtrudeGeometry,
  BackSide,
  type Group,
  type Mesh,
  Shape,
  SRGBColorSpace,
  type Texture,
} from "three";
import { roundedBox } from "./shapes";
import type { Palette } from "@/components/three/palette";
import { Inked, paperRamp, useDisposeAll } from "@/components/three/props";
import { shadeOf } from "@/components/three/room";
import { toonGradient } from "@/components/three/solid";
import type { Faces } from "@/components/desk/desk-scene/sheet-art";
import { PAGE_PX } from "@/config/casebook";

/** CSS px of the printed page per metre of paper: the page's DOM is laid out at this fixed size. */
export const PX_PER_M = PAGE_PX.height / 0.24;

/**
 * The Casebook in metres, in book space: the open spread lies in x (spine at 0, recto to +x) and y (head up), facing +z.
 * A quarto ledger, 240 mm tall, 3 mm boards with 3 mm squares, a 20 mm text block opened near its front.
 */
export const BOOK = (() => {
  const height = 0.24;
  const flat = PAGE_PX.width / PX_PER_M;
  const gutter = 0.022;
  const board = 0.0028;
  const square = 0.003;
  const left = 0.0014;
  const right = 0.0186;
  const hinge = (2 * board + left + right) / 2;
  const root = board + left + 0.3 * (right - left);
  return { height, flat, gutter, board, square, left, right, hinge, root, length: gutter + flat } as const;
})();

const smooth = (u: number) => u * u * (3 - 2 * u);
/** The angle a page makes with the open book's plane at arc length `s` from the spine: `alpha` at the root, flat past the gutter. */
export const rootAngle = (alpha: number, s: number) => alpha * (1 - smooth(Math.min(1, s / BOOK.gutter)));

/** Rise and run of the gutter curve for a root angle. */
function gutterEnd(alpha: number) {
  let [x, z] = [0, 0];
  const steps = 48;
  for (let i = 0; i < steps; i++) {
    const angle = rootAngle(alpha, ((i + 0.5) / steps) * BOOK.gutter);
    x += (Math.cos(angle) * BOOK.gutter) / steps;
    z += (Math.sin(angle) * BOOK.gutter) / steps;
  }
  return { x, z };
}

/** The root angle whose gutter curve rises by `rise` (negative: falls). */
function solveAlpha(rise: number) {
  let [low, high] = [-1.5, 1.5];
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (gutterEnd(mid).z < rise) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** One side's page: where its gutter curve ends, its height, and its root angle, with the curve scaled by `open` (0 closed flat). */
export function side(which: "left" | "right", open = 1) {
  const top = BOOK.board + BOOK[which];
  const alpha = solveAlpha((top - BOOK.root) * open);
  const end = gutterEnd(alpha);
  return { top, alpha, root: top - end.z, run: end.x, edge: end.x + BOOK.flat };
}

export const SIDES = { left: side("left"), right: side("right") };
/** Boards: from the hinge to a square past the farther fore edge. */
export const BOARD = { width: Math.max(SIDES.left.edge, SIDES.right.edge) + BOOK.square - BOOK.hinge, height: BOOK.height + 2 * BOOK.square };

/** Points of a page's surface from root to fore edge in book space (x, z), `steps` along the gutter curve. */
function surface(which: "left" | "right", open: number, steps = 16) {
  const s = side(which, open);
  const sign = which === "right" ? 1 : -1;
  const points: [number, number][] = [[0, s.root]];
  let [x, z] = [0, s.root];
  for (let i = 0; i < steps; i++) {
    const angle = rootAngle(s.alpha, ((i + 0.5) / steps) * BOOK.gutter);
    x += (Math.cos(angle) * BOOK.gutter) / steps;
    z += (Math.sin(angle) * BOOK.gutter) / steps;
    points.push([sign * x, z]);
  }
  points.push([sign * s.edge, s.top]);
  return points;
}

/** How far the closed book's rounded back sits from the spine line at height `z`: the spine's inner arc. */
function roundedBack(z: number) {
  const { hinge: h, board: t } = BOOK;
  const [d, r] = [z - h, h - t];
  return Math.abs(d) < r ? h - Math.sqrt(r * r - d * d) : h;
}

/**
 * The page surface as it lies on its block: the gutter curve for `open`, held inside the rounded back while the book is
 * shut so neither the block nor its print pokes out through the spine.
 */
function blockSurface(which: "left" | "right", open: number, steps = 16) {
  const sign = which === "right" ? 1 : -1;
  const back = (z: number) => sign * (1 - open) * roundedBack(z);
  const points = surface(which, open, steps).map(([x, z]): [number, number] => [sign * Math.max(Math.abs(x), Math.abs(back(z))), z]);
  return { points, back };
}

/**
 * A text block: the page surface over the board, extruded the page's height. Its spine side follows the rounded back
 * inside the spine while the book is shut and straightens to the gutter as it opens (`open`).
 */
function blockGeometry(which: "left" | "right", open: number) {
  const { points, back } = blockSurface(which, open);
  const [, root] = points[0];
  const shape = new Shape();
  shape.moveTo(back(BOOK.board), BOOK.board);
  shape.lineTo(points.at(-1)![0], BOOK.board);
  for (const [x, z] of [...points].reverse()) shape.lineTo(x, z);
  for (let i = 1; i < 8; i++) {
    const z = root + ((BOOK.board - root) * i) / 8;
    shape.lineTo(back(z), z);
  }
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: BOOK.height, bevelEnabled: false, curveSegments: 1 })
    .rotateX(Math.PI / 2)
    .translate(0, BOOK.height / 2, 0);
}

/** Ruled page edges down the fore edge and along the tail, so the block reads as leaves, not a slab. */
function leafLines(which: "left" | "right") {
  const s = SIDES[which];
  const sign = which === "right" ? 1 : -1;
  const lines: number[] = [];
  const count = Math.max(1, Math.round((s.top - BOOK.board) / 0.004));
  for (let i = 1; i < count; i++) {
    const z = BOOK.board + ((s.top - BOOK.board) * i) / count;
    const x = sign * (s.edge + 0.0002);
    lines.push(x, -BOOK.height / 2, z, x, BOOK.height / 2, z);
    for (const y of [-BOOK.height / 2 - 0.0002, BOOK.height / 2 + 0.0002]) lines.push(sign * (s.run + 0.004), y, z, x, y, z);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(lines), 3));
  return geometry;
}

/** A page's printed surface as a ribbon over its block at `open`, u from the gutter (recto) or the fore edge (verso). */
function ribbon(which: "left" | "right", open: number) {
  const { points } = blockSurface(which, open, 24);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = lengths.at(-1)!;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  points.forEach(([x, z], i) => {
    const u = which === "right" ? lengths[i] / total : 1 - lengths[i] / total;
    position.push(x, -BOOK.height / 2, z + 0.0002, x, BOOK.height / 2, z + 0.0002);
    uv.push(u, 0, u, 1);
    if (i > 0) {
      const a = (i - 1) * 2;
      if (which === "right") index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export const SPINE_SEGMENTS = 20;

/**
 * The spine's cloth between the boards' hinge edges: an arc of the length the closed book's round back needs, relaxing
 * towards a shallow hollow under the gutter as the book opens. `angle` is the front board's turn (pi closed, 0 open).
 */
export function spinePoints(angle: number, out: Float32Array) {
  const { hinge: h, board: t } = BOOK;
  const [over, proud] = [0.0015, 0.0003];
  const [ax, az] = [h + over, -proud];
  const bxr = -(h + over) * Math.cos(angle) - (h + proud) * Math.sin(angle);
  const bzr = h + (h + over) * Math.sin(angle) - (h + proud) * Math.cos(angle);
  const [cx, cz] = [bxr - ax, bzr - az];
  const chord = Math.hypot(cx, cz);
  const closedness = angle / Math.PI;
  const length = Math.PI * h * closedness + 2.16 * h * (1 - closedness);
  let theta = Math.PI / 2;
  for (let i = 0; i < 40; i++) {
    const f = Math.sin(theta) / theta - chord / length;
    const d = (theta * Math.cos(theta) - Math.sin(theta)) / (theta * theta);
    theta = Math.min(Math.PI - 1e-3, Math.max(1e-3, theta - f / d));
  }
  const radius = length / (2 * theta);
  const [dx, dz] = [cx / chord, cz / chord];
  const [nx, nz] = [-dz, dx];
  const [mx, mz] = [(ax + bxr) / 2, (az + bzr) / 2];
  const centre = [mx - nx * radius * Math.cos(theta), mz - nz * radius * Math.cos(theta)];
  for (let i = 0; i <= SPINE_SEGMENTS; i++) {
    const phi = -theta + (2 * theta * i) / SPINE_SEGMENTS;
    const [ox, oz] = [nx * Math.cos(phi) + dx * Math.sin(phi), nz * Math.cos(phi) + dz * Math.sin(phi)];
    out.set([centre[0] + radius * ox, centre[1] + radius * oz, centre[0] + (radius - t) * ox, centre[1] + (radius - t) * oz], i * 4);
  }
  return out;
}

/** The spine as a cloth strip whose arc is rewritten when the cover turns: outer and inner faces and the two end caps. */
export function spineGeometry() {
  const rows = SPINE_SEGMENTS + 1;
  const position = new Float32Array(rows * 8 * 3);
  const index: number[] = [];
  for (let i = 0; i < SPINE_SEGMENTS; i++) {
    const v = (k: number, ring: number) => (i + k) * 8 + ring;
    for (const [a, b] of [
      [0, 1],
      [3, 2],
      [4, 5],
      [7, 6],
    ] as const) {
      index.push(v(0, a), v(1, a), v(0, b), v(0, b), v(1, a), v(1, b));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

const scratch = new Float32Array((SPINE_SEGMENTS + 1) * 4);

/** Writes the spine's arc for a cover angle into its geometry: outer and inner at the tail, then at the head. */
export function updateSpine(geometry: BufferGeometry, angle: number, line?: BufferGeometry) {
  spinePoints(angle, scratch);
  const position = geometry.getAttribute("position") as BufferAttribute;
  const y = BOARD.height / 2;
  for (let i = 0; i <= SPINE_SEGMENTS; i++) {
    const [ox, oz, ix, iz] = scratch.subarray(i * 4, i * 4 + 4);
    const ring = [
      [ox, -y, oz],
      [ox, y, oz],
      [ix, -y, iz],
      [ix, y, iz],
      [ox, -y, oz],
      [ix, -y, iz],
      [ox, y, oz],
      [ix, y, iz],
    ];
    ring.forEach((p, k) => position.setXYZ(i * 8 + k, p[0], p[1], p[2]));
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  if (line) {
    const ends = line.getAttribute("position") as BufferAttribute;
    for (let i = 0; i <= SPINE_SEGMENTS; i++) {
      ends.setXYZ(i, scratch[i * 4], -y - 0.0002, scratch[i * 4 + 1]);
      ends.setXYZ(SPINE_SEGMENTS + 1 + i, scratch[i * 4], y + 0.0002, scratch[i * 4 + 1]);
    }
    ends.needsUpdate = true;
    line.computeBoundingSphere();
  }
}

/** The cover's paper label: CASEBOOK over the owner's name inside a double rule. */
export function drawCoverLabel(palette: Palette, faces: Faces, name: string) {
  const [width, height] = [720, 440];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d")!;
  c.fillStyle = palette.sheet.getStyle();
  c.fillRect(0, 0, width, height);
  c.strokeStyle = palette.line.getStyle();
  c.lineWidth = 7;
  c.strokeRect(18, 18, width - 36, height - 36);
  c.lineWidth = 2.5;
  c.strokeRect(34, 34, width - 68, height - 68);
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillStyle = palette.line.getStyle();
  c.font = `300 38px ${faces.display}`;
  c.letterSpacing = "10px";
  c.fillText("LUDWIG.", width / 2 + 5, 118);
  c.font = `700 112px ${faces.display}`;
  c.letterSpacing = "6px";
  c.fillText("CASEBOOK", width / 2 + 3, 250);
  c.fillStyle = palette.red.getStyle();
  c.fillRect(width / 2 - 60, 282, 120, 6);
  c.fillStyle = palette.line.getStyle();
  c.font = `700 40px ${faces.display}`;
  c.letterSpacing = "6px";
  c.fillText(name.toUpperCase(), width / 2 + 3, 352);
  return texture(canvas);
}

/** The headband's silk: alternate blood and paper wraps around the cord (along its length, the cylinder's v), as a bound book's are worked. */
export function drawHeadband(palette: Palette) {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 64;
  const c = canvas.getContext("2d")!;
  for (let i = 0; i < 16; i++) {
    c.fillStyle = (i % 2 ? palette.sheet : palette.blood).getStyle();
    c.fillRect(0, i * 4, 8, 4);
  }
  return texture(canvas);
}

function texture(canvas: HTMLCanvasElement) {
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 8;
  return made;
}

let blank: DataTexture | null = null;

/**
 * A one-texel map that leaves the colour as it is: a page's printed surface and the leaf keep the same material (and
 * shader) whether or not they have a page to show, so starting a turn compiles and mounts nothing.
 */
export function unprinted() {
  if (!blank) {
    blank = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    blank.needsUpdate = true;
  }
  return blank;
}

export type PageTextures = { left?: Texture; right?: Texture };

/**
 * The Casebook, in book space. `open` (0 closed, 1 open) shapes the blocks' gutter curves; the front half's turn and the
 * spine are posed every frame by the caller through `front` and `spine`. `pages` are drawn on the two page surfaces only
 * while the DOM pages are hidden (a turn); at rest the page surfaces are bare paper under the real text.
 */
export function CasebookBook({
  palette,
  label,
  headband,
  open,
  front,
  spine,
  spineEnds,
  spineHull,
  pages,
  cast,
}: {
  palette: Palette;
  label?: Texture;
  headband?: Texture;
  open: number;
  front: RefObject<Group | null>;
  spine: BufferGeometry;
  spineEnds: BufferGeometry;
  spineHull: RefObject<Mesh | null>;
  pages: PageTextures;
  cast: boolean;
}) {
  const { board: t, hinge: h } = BOOK;
  const fixed = useMemo(
    () => ({
      board: roundedBox(BOARD.width, BOARD.height, t, 2, 0.0009),
      lines: { left: leafLines("left"), right: leafLines("right") },
      band: new CylinderGeometry(0.0013, 0.0013, 1.6 * h, 16, 1).rotateZ(Math.PI / 2),
      tooling: (() => {
        const inset = 0.009;
        const [w, hh] = [BOARD.width / 2 - inset, BOARD.height / 2 - inset];
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new BufferAttribute(new Float32Array([-w, -hh, 0, w, -hh, 0, w, -hh, 0, w, hh, 0, w, hh, 0, -w, hh, 0, -w, hh, 0, -w, -hh, 0]), 3));
        return geometry;
      })(),
      joint: (() => {
        const [x, y] = [BOARD.width / 2 - 0.0006, BOARD.height / 2 - 0.0012];
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new BufferAttribute(new Float32Array([x, -y, -0.0002, x, y, -0.0002, x - 0.0045, -y, -0.0002, x - 0.0045, y, -0.0002]), 3));
        return geometry;
      })(),
    }),
    [t, h],
  );
  useDisposeAll({ board: fixed.board, band: fixed.band, tooling: fixed.tooling, joint: fixed.joint, l: fixed.lines.left, r: fixed.lines.right });
  const step = Math.round(open * 12) / 12;
  const blocks = useMemo(
    () => ({ left: blockGeometry("left", step), right: blockGeometry("right", step), printLeft: ribbon("left", step), printRight: ribbon("right", step) }),
    [step],
  );
  useDisposeAll(blocks);
  const shade = shadeOf(palette);
  const cloth = { colour: palette.blood, line: palette.line, cast };
  const boardX = h + BOARD.width / 2;

  return (
    <group>
      <Inked {...cloth} geometry={fixed.board} position={[boardX, 0, t / 2]} />
      <lineSegments geometry={fixed.joint} position={[boardX, 0, 0]} rotation={[0, 0, Math.PI]}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
      <Inked geometry={blocks.right} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} cast={cast} />
      <lineSegments geometry={fixed.lines.right}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
      <mesh geometry={blocks.printRight} receiveShadow visible={Boolean(pages.right)}>
        <meshToonMaterial map={pages.right ?? unprinted()} gradientMap={paperRamp()} />
      </mesh>
      <mesh geometry={blocks.printRight} position={[0, 0, 0.0001]} receiveShadow renderOrder={2}>
        <shadowMaterial color={shade.colour} opacity={shade.opacity * 0.7} />
      </mesh>
      <mesh ref={spineHull}>
        <meshBasicMaterial color={palette.line} side={BackSide} />
      </mesh>
      <mesh geometry={spine} castShadow={cast}>
        <meshToonMaterial color={palette.blood} side={DoubleSide} gradientMap={toonGradient()} />
      </mesh>
      <lineSegments geometry={spineEnds}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
      {open > 0.95 && headband &&
        [-1, 1].map((end) => (
          <mesh key={end} geometry={fixed.band} position={[0, end * (BOOK.height / 2 + 0.0004), BOOK.root - 0.002]}>
            <meshToonMaterial map={headband} gradientMap={toonGradient()} />
          </mesh>
        ))}
      <group ref={front} position={[0, 0, h]}>
        <group position={[0, 0, -h]}>
          <Inked {...cloth} geometry={fixed.board} position={[-boardX, 0, t / 2]} />
          <lineSegments geometry={fixed.joint} position={[-boardX, 0, 0]}>
            <lineBasicMaterial color={palette.line} />
          </lineSegments>
          <lineSegments geometry={fixed.tooling} position={[-boardX, 0, -0.0002]}>
            <lineBasicMaterial color={palette.line} />
          </lineSegments>
          {label && (
            <mesh position={[-boardX, 0.035, -0.0003]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.104, 0.0636]} />
              <meshToonMaterial map={label} gradientMap={paperRamp()} />
            </mesh>
          )}
          <Inked geometry={blocks.left} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} cast={cast} />
          <lineSegments geometry={fixed.lines.left}>
            <lineBasicMaterial color={palette.line} />
          </lineSegments>
          <mesh geometry={blocks.printLeft} receiveShadow visible={Boolean(pages.left)}>
            <meshToonMaterial map={pages.left ?? unprinted()} gradientMap={paperRamp()} />
          </mesh>
          <mesh geometry={blocks.printLeft} position={[0, 0, 0.0001]} receiveShadow renderOrder={2}>
            <shadowMaterial color={shade.colour} opacity={shade.opacity * 0.7} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export const LEAF = { columns: 40, rows: 8 } as const;

/** The turning leaf's grid: positions are rewritten every frame by `poseLeaf`; the back shares them with mirrored u. */
export function leafGeometries() {
  const { columns, rows } = LEAF;
  const count = (columns + 1) * (rows + 1);
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const uvFront: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      uvFront.push(i / columns, j / rows);
      if (i < columns && j < rows) {
        const a = j * (columns + 1) + i;
        const b = a + columns + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const front = new BufferGeometry();
  front.setAttribute("position", position);
  /** Filled by `poseLeaf`; there from the start, so the warm-up links the program the turn draws with (T291). */
  front.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3), 3));
  front.setAttribute("uv", new BufferAttribute(new Float32Array(uvFront), 2));
  front.setIndex(index);
  const back = new BufferGeometry();
  back.setAttribute("position", position);
  back.setAttribute("uv", new BufferAttribute(new Float32Array(uvFront.map((v, k) => (k % 2 === 0 ? 1 - v : v))), 2));
  back.setIndex(index);
  const edge = new BufferGeometry();
  const points = 2 * (columns + 1) + rows;
  edge.setAttribute("position", new BufferAttribute(new Float32Array(points * 3), 3));
  edge.setIndex(Array.from({ length: points - 1 }, (_, i) => [i, i + 1]).flat());
  return { front, back, edge };
}

const LIFT = 0.0006;

/**
 * Poses the leaf for a turn: `p` 0 lies on the recto's block, 1 on the verso's. Each row is integrated along its arc
 * length from the spine, so the paper never stretches: its angle is the turn, the two rest curves mixed by the turn,
 * and a bend that is greatest mid-turn (`bend`, positive when the fore edge leads) and leans with `corner` from tail to head.
 */
export function poseLeaf(geometries: ReturnType<typeof leafGeometries>, p: number, bend: number, corner: number) {
  const { columns, rows } = LEAF;
  const position = geometries.front.getAttribute("position") as BufferAttribute;
  const edge = geometries.edge.getAttribute("position") as BufferAttribute;
  const theta = p * Math.PI;
  const [aR, aL] = [SIDES.right.alpha, SIDES.left.alpha];
  const ds = BOOK.length / columns;
  const lift = Math.sin(theta);
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const y = (v - 0.5) * BOOK.height;
    const lean = 1 + corner * (v - 0.5) * 2;
    let [x, z] = [0, BOOK.root + LIFT];
    for (let i = 0; i <= columns; i++) {
      position.setXYZ(j * (columns + 1) + i, x, y, z);
      const s = (i + 0.5) * ds;
      const phi = theta + (1 - p) * rootAngle(aR, s) - p * rootAngle(aL, s) + bend * lift * lean * (s / BOOK.length);
      x += Math.cos(phi) * ds;
      z += Math.sin(phi) * ds;
    }
  }
  position.needsUpdate = true;
  geometries.front.computeVertexNormals();
  geometries.front.computeBoundingSphere();
  const at = (i: number, j: number) => j * (columns + 1) + i;
  let k = 0;
  const copy = (index: number) => edge.setXYZ(k++, position.getX(index), position.getY(index), position.getZ(index));
  for (let i = 0; i <= columns; i++) copy(at(i, 0));
  for (let j = 1; j <= rows; j++) copy(at(columns, j));
  for (let i = columns; i >= 0; i--) copy(at(i, rows));
  edge.needsUpdate = true;
  geometries.edge.computeBoundingSphere();
}
