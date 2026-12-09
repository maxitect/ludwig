import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { AXIS, grainUV } from "@/components/three/wood";

/** A box by its two corners in scene millimetres: x1, y1, z1, x2, y2, z2. */
export type Span = readonly [number, number, number, number, number, number];
export type Grain = keyof typeof AXIS;

/** The surfaces of the room, each drawn as one merged mesh. */
/** `ash` is paper-shade under the deep turned ramp, so a heap seen from above still shows its sides. */
export type Finish = "walnut" | "ivory" | "stone" | "ash" | "ink" | "red";

/** One solid of the room: a geometry already placed in scene millimetres, its finish and, for walnut, its grain. */
export type Piece = { geometry: BufferGeometry; finish: Finish; grain?: Grain };

const centre = (s: Span) => [(s[0] + s[3]) / 2, (s[1] + s[4]) / 2, (s[2] + s[5]) / 2] as const;
const size = (s: Span) => [s[3] - s[0], s[4] - s[1], s[5] - s[2]] as const;

export const block = (span: Span, finish: Finish, grain: Grain = "x"): Piece => {
  const [w, h, d] = size(span);
  const [x, y, z] = centre(span);
  return { geometry: new BoxGeometry(w, h, d).translate(x, y, z), finish, grain };
};

/** A soft box (cushions, pillows, shades) with its corners rounded by `radius`. */
export const cushion = (span: Span, finish: Finish, radius: number): Piece => {
  const [w, h, d] = size(span);
  const [x, y, z] = centre(span);
  return { geometry: new RoundedBoxGeometry(w, h, d, 3, radius).translate(x, y, z), finish };
};

/** A cylinder standing on `y`, or lying along x when `along` is "x". */
export function cylinder(
  { x, y, z, radius, length, along = "y", segments = 32 }:
  { x: number; y: number; z: number; radius: number; length: number; along?: "x" | "y" | "z"; segments?: number },
  finish: Finish,
  grain: Grain = along,
): Piece {
  const geometry = new CylinderGeometry(radius, radius, length, segments);
  if (along === "x") geometry.rotateZ(Math.PI / 2);
  if (along === "z") geometry.rotateX(Math.PI / 2);
  geometry.translate(x, along === "y" ? y + length / 2 : y, z);
  return { geometry, finish, grain };
}

/** A flat outline in the x-z plane, from corner points, extruded upward from `y` by `height`. */
export function slab(points: readonly (readonly [number, number])[], y: number, height: number, finish: Finish): Piece {
  const shape = new Shape(points.map(([x, z]) => new Vector2(x, -z)));
  const geometry = new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  return { geometry, finish };
}

/** A plane outline in the z-y plane at `x`, facing -x (into the room from the right wall). */
export function pane(points: readonly (readonly [number, number])[], x: number, finish: Finish): Piece {
  const geometry = new ShapeGeometry(new Shape(points.map(([z, y]) => new Vector2(z, y))));
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(x, 0, 0);
  return { geometry, finish };
}

/** A plane outline in the x-y plane at `z`, facing +z (into the room from the back wall). */
export function facing(points: readonly (readonly [number, number])[], z: number, finish: Finish): Piece {
  const geometry = new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))));
  geometry.translate(0, 0, z);
  return { geometry, finish };
}

/** A thin tube through the given points: the still thread of smoke. */
export function thread(points: readonly (readonly [number, number, number])[], radius: number, finish: Finish): Piece {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
  return { geometry: new TubeGeometry(curve, 64, radius, 8, false), finish };
}

/**
 * A low heap: the top half of a coarse sphere squashed to `height`, resting on `y`, turned by `turn` radians. Its few
 * facets meet at sharp angles, so the crease lines draw it as a heap of ash rather than a smooth dome.
 */
export function mound(
  { x, y, z, width, height, depth, turn = 0 }: { x: number; y: number; z: number; width: number; height: number; depth: number; turn?: number },
  finish: Finish,
): Piece {
  const geometry = new SphereGeometry(1, 9, 4, turn, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(width / 2, height, depth / 2).translate(x, y, z);
  return { geometry, finish };
}

/** A curved band, the part of a ring between `inner` and `outer` that spans `from` to `to` degrees about y (0 faces +z). */
export function arcBand(
  { inner, outer, from, to, y, height }: { inner: number; outer: number; from: number; to: number; y: number; height: number },
  finish: Finish,
): Piece {
  const [a, b] = [(from * Math.PI) / 180, (to * Math.PI) / 180];
  const shape = new Shape();
  const at = (r: number, t: number) => new Vector2(r * Math.sin(t), -r * Math.cos(t));
  const steps = Math.max(8, Math.round((to - from) / 6));
  shape.moveTo(at(outer, a).x, at(outer, a).y);
  for (let i = 1; i <= steps; i++) shape.lineTo(at(outer, a + ((b - a) * i) / steps).x, at(outer, a + ((b - a) * i) / steps).y);
  for (let i = steps; i >= 0; i--) shape.lineTo(at(inner, a + ((b - a) * i) / steps).x, at(inner, a + ((b - a) * i) / steps).y);
  const geometry = new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  return { geometry, finish, grain: "y" };
}

/** Turns and moves pieces as one: a turn of `yaw` degrees about y through the origin, then a move to `at`. */
export function place(pieces: Piece[], { at, yaw = 0, roll }: { at: readonly [number, number, number]; yaw?: number; roll?: { pivot: readonly [number, number, number]; degrees: number } }) {
  const matrix = new Matrix4();
  if (roll) {
    const [px, py, pz] = roll.pivot;
    matrix
      .makeTranslation(px, py, pz)
      .multiply(new Matrix4().makeRotationZ((roll.degrees * Math.PI) / 180))
      .multiply(new Matrix4().makeTranslation(-px, -py, -pz));
  }
  matrix.premultiply(new Matrix4().makeRotationY((yaw * Math.PI) / 180)).premultiply(new Matrix4().makeTranslation(...at));
  for (const piece of pieces) piece.geometry.applyMatrix4(matrix);
  return pieces;
}

/** Position and normal only, unindexed, so any geometries merge. */
function bare(geometry: BufferGeometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!flat.getAttribute("normal")) flat.computeVertexNormals();
  return flat;
}

function concat(geometries: BufferGeometry[], names: readonly string[]) {
  const merged = new BufferGeometry();
  for (const name of names) {
    const parts = geometries.map((geometry) => geometry.getAttribute(name).array as Float32Array);
    const array = new Float32Array(parts.reduce((total, part) => total + part.length, 0));
    let offset = 0;
    for (const part of parts) {
      array.set(part, offset);
      offset += part.length;
    }
    merged.setAttribute(name, new BufferAttribute(array, name === "uv" ? 2 : 3));
  }
  return merged;
}

/** Every piece of one finish as one geometry. */
export function mergeFinish(pieces: Piece[]) {
  return concat(pieces.map(({ geometry }) => bare(geometry)), ["position", "normal"]);
}

/**
 * Every walnut piece as one geometry with grain-following UVs (`grainUV`, which works in metres, so each piece is
 * scaled down for it and back), long grain in group 0 and end grain in group 1.
 */
export function mergeWalnut(pieces: Piece[]) {
  const sides: BufferGeometry[] = [];
  const ends: BufferGeometry[] = [];
  for (const { geometry, grain = "x" } of pieces) {
    const mapped = grainUV(bare(geometry).clone().scale(0.001, 0.001, 0.001), AXIS[grain]);
    mapped.scale(1000, 1000, 1000);
    const [side, end] = mapped.groups;
    const slice = (start: number, count: number) => {
      const part = new BufferGeometry();
      for (const name of ["position", "normal", "uv"] as const) {
        const attribute = mapped.getAttribute(name);
        const width = attribute.itemSize;
        part.setAttribute(name, new BufferAttribute((attribute.array as Float32Array).slice(start * width, (start + count) * width), width));
      }
      return part;
    };
    sides.push(slice(side.start, side.count));
    if (end) ends.push(slice(end.start, end.count));
  }
  const merged = concat([...sides, ...ends], ["position", "normal", "uv"]);
  const sideCount = sides.reduce((total, part) => total + part.getAttribute("position").count, 0);
  merged.addGroup(0, sideCount, 0);
  merged.addGroup(sideCount, merged.getAttribute("position").count - sideCount, 1);
  return merged;
}
