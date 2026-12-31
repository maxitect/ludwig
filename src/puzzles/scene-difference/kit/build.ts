import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Path,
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

/**
 * The surfaces of a room, each drawn as one merged mesh. `oak`, `plaster`, `brick`, `soot`, `linen`, `wool` and `rug`
 * take a colour map tinted to the palette (`MAPPED`); `ash` is paper-shade under the deep turned ramp, so a heap seen
 * from above still shows its sides; `glow`, `fire` and `flame` are lit from within (lamp shades, the fire's core, middle and edge); `wash` is the lamps' light thrown on the wall; `snow`, `fell` and `sky` are
 * the moonlit night outside the window, unlit (the near snow, the far snow and the sky); `drift` is the snow banked
 * against the glass, lit by the room's lamps; `frost` is a drawn map of ice crystals, cut out by its alpha.
 */
export type Finish =
  | "walnut"
  | "oak"
  | "plaster"
  | "brick"
  | "soot"
  | "linen"
  | "wool"
  | "rug"
  | "ivory"
  | "stone"
  | "ash"
  | "leather"
  | "ink"
  | "red"
  | "glow"
  | "wash"
  | "fire"
  | "flame"
  | "snow"
  | "fell"
  | "drift"
  | "sky"
  | "frost";

/** The finishes whose pieces carry planar UVs for a colour map. */
export const MAPPED: ReadonlySet<Finish> = new Set(["oak", "plaster", "brick", "soot", "linen", "wool", "rug", "frost"]);

/** How a mapped piece's map is laid: millimetres per tile across and up its faces, and where the first tile starts. */
export type Mapping = { size: readonly [number, number]; origin?: readonly [number, number] };

/** One solid of the room: a geometry already placed in scene millimetres, its finish, and its grain or its mapping. */
export type Piece = { geometry: BufferGeometry; finish: Finish; grain?: Grain; map?: Mapping };

/** Gives a mapped piece its mapping. */
export const mapped = (piece: Piece, map: Mapping): Piece => ({ ...piece, map });

const centre = (s: Span) => [(s[0] + s[3]) / 2, (s[1] + s[4]) / 2, (s[2] + s[5]) / 2] as const;
const size = (s: Span) => [s[3] - s[0], s[4] - s[1], s[5] - s[2]] as const;

export const block = (span: Span, finish: Finish, grain: Grain = "x"): Piece => {
  const [w, h, d] = size(span);
  const [x, y, z] = centre(span);
  return { geometry: new BoxGeometry(w, h, d).translate(x, y, z), finish, grain };
};

/** A soft box (cushions, pillows, shades) with its corners rounded by `radius`, in `steps` facets: 3 for one seen near, 2 for one of many. */
export const cushion = (span: Span, finish: Finish, radius: number, steps = 3): Piece => {
  const [w, h, d] = size(span);
  const [x, y, z] = centre(span);
  return { geometry: new RoundedBoxGeometry(w, h, d, steps, radius).translate(x, y, z), finish };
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

/** A turned solid standing on y = 0: its profile's radii and heights from the foot up. */
export function turned(profile: readonly (readonly [number, number])[], finish: Finish, segments = 28): Piece {
  return { geometry: new LatheGeometry(profile.map(([radius, y]) => new Vector2(radius, y)), segments), finish, grain: "y" };
}

/** A ball, of `sides` faces round: under 15, their edges meet sharply enough to be drawn. */
export const ball = ({ x, y, z, radius, sides = 12 }: { x: number; y: number; z: number; radius: number; sides?: number }, finish: Finish): Piece => ({
  geometry: new SphereGeometry(radius, sides, 8).translate(x, y, z),
  finish,
});

/**
 * A wall in the x-y plane, `length` by `height`, its face at z = 0 and `thick` behind it, with `holes` (x1, y1, x2, y2)
 * cut through. One solid, so no seam shows where a window or a door is let into it.
 */
export function wall(
  { length, height, thick, holes }: { length: number; height: number; thick: number; holes: readonly (readonly [number, number, number, number])[] },
  finish: Finish,
): Piece {
  const x = length / 2;
  // A door's hole runs to the floor, so it is part of the outline: a hole may not touch the edge.
  const outline: Vector2[] = [new Vector2(-x, 0)];
  for (const [x1, , x2, y2] of holes.filter(([, y1]) => y1 <= 0).toSorted((a, b) => a[0] - b[0])) {
    outline.push(new Vector2(x1, 0), new Vector2(x1, y2), new Vector2(x2, y2), new Vector2(x2, 0));
  }
  outline.push(new Vector2(x, 0), new Vector2(x, height), new Vector2(-x, height));
  const shape = new Shape(outline);
  for (const [x1, y1, x2, y2] of holes) {
    if (y1 > 0) shape.holes.push(new Path([new Vector2(x1, y1), new Vector2(x1, y2), new Vector2(x2, y2), new Vector2(x2, y1)]));
  }
  return { geometry: new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick), finish };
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

/** A thin tube through the given points, its radius running from `from` at the start to `to` at the end, in `steps` lengths of `faces` sides. */
export function thread(
  points: readonly (readonly [number, number, number])[],
  { from, to, steps = 64, faces = 10 }: { from: number; to: number; steps?: number; faces?: number },
  finish: Finish,
): Piece {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
  const geometry = new TubeGeometry(curve, steps, 1, faces, false);
  const position = geometry.getAttribute("position");
  const rings = steps + 1;
  const sides = position.count / rings;
  const centre = new Vector3();
  const at = new Vector3();
  for (let ring = 0; ring < rings; ring++) {
    const u = ring / (rings - 1);
    curve.getPointAt(u, centre);
    const radius = from + (to - from) * u;
    for (let side = 0; side < sides; side++) {
      const i = ring * sides + side;
      at.fromBufferAttribute(position, i).sub(centre).multiplyScalar(radius).add(centre);
      position.setXYZ(i, at.x, at.y, at.z);
    }
  }
  geometry.computeVertexNormals();
  return { geometry, finish };
}

/** A flat flame facing the room: a pointed tongue `width` wide and `height` tall, standing on (x, y) at depth z. */
export function tongue({ x, y, z, width, height, lean = 0 }: { x: number; y: number; z: number; width: number; height: number; lean?: number }, finish: Finish): Piece {
  const shape = new Shape();
  const w = width / 2;
  shape.moveTo(x - w, y);
  shape.bezierCurveTo(x - w * 1.1, y + height * 0.45, x + lean - w * 0.2, y + height * 0.7, x + lean, y + height);
  shape.bezierCurveTo(x + lean + w * 0.25, y + height * 0.65, x + w * 1.1, y + height * 0.4, x + w, y);
  shape.closePath();
  const geometry = new ShapeGeometry(shape, 12);
  geometry.translate(0, 0, z);
  return { geometry, finish };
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

/** Where a kit piece stands: a turn of `yaw` whole degrees about the vertical through its own origin, then a move to `at`. */
export type Stand = { at: readonly [number, number, number]; yaw?: number; roll?: { pivot: readonly [number, number, number]; degrees: number } };

/** The grain of a board that lay along `grain` once it is turned: a turn nearer a quarter than a half swaps x and z. */
const turnedGrain = (grain: Grain, yaw: number): Grain =>
  grain === "y" || Math.abs(Math.sin((yaw * Math.PI) / 180)) < Math.SQRT1_2 ? grain : grain === "x" ? "z" : "x";

/** Turns and moves pieces as one, `roll` first (about z, through its pivot): their grain turns with them. */
export function place(pieces: Piece[], { at, yaw = 0, roll }: Stand): Piece[] {
  const matrix = new Matrix4();
  if (roll) {
    const [px, py, pz] = roll.pivot;
    matrix
      .makeTranslation(px, py, pz)
      .multiply(new Matrix4().makeRotationZ((roll.degrees * Math.PI) / 180))
      .multiply(new Matrix4().makeTranslation(-px, -py, -pz));
  }
  matrix.premultiply(new Matrix4().makeRotationY((yaw * Math.PI) / 180)).premultiply(new Matrix4().makeTranslation(...at));
  return pieces.map((piece) => {
    piece.geometry.applyMatrix4(matrix);
    return piece.grain ? { ...piece, grain: turnedGrain(piece.grain, yaw) } : piece;
  });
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

/** Default tiles by finish, in millimetres across and up. */
const TILES: Partial<Record<Finish, readonly [number, number]>> = {
  oak: [1600, 1600],
  plaster: [1400, 1400],
  brick: [1150, 560],
  soot: [1150, 560],
  linen: [420, 420],
  wool: [420, 420],
};

/**
 * Planar UVs: each triangle is projected on the plane its normal faces most (x-z for tops, x-y for fronts, z-y for
 * ends), in tiles of `size` millimetres from `origin`, so neighbouring faces of a wall continue one map.
 */
function planar(source: BufferGeometry, { size: [su, sv], origin: [ou, ov] = [0, 0] }: Mapping) {
  const geometry = bare(source);
  const position = geometry.getAttribute("position");
  const uv = new Float32Array(position.count * 2);
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let t = 0; t < position.count / 3; t++) {
    a.fromBufferAttribute(position, 3 * t);
    b.fromBufferAttribute(position, 3 * t + 1).sub(a);
    c.fromBufferAttribute(position, 3 * t + 2).sub(a);
    const n = b.cross(c);
    const [nx, ny, nz] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    for (let k = 0; k < 3; k++) {
      const i = 3 * t + k;
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const [u, v] = ny >= nx && ny >= nz ? [x, -z] : nz >= nx ? [x, y] : [z, y];
      uv.set([(u - ou) / su, (v - ov) / sv], i * 2);
    }
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  return geometry;
}

/** Every piece of one finish as one geometry, with planar UVs where the finish takes a map. */
export function mergeFinish(pieces: Piece[], finish: Finish) {
  if (!MAPPED.has(finish)) return concat(pieces.map(({ geometry }) => bare(geometry)), ["position", "normal"]);
  const tile = TILES[finish] ?? [1000, 1000];
  return concat(
    pieces.map(({ geometry, map }) => planar(geometry, map ?? { size: tile })),
    ["position", "normal", "uv"],
  );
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

/** A cone standing on `y`: a fir, a lamp's finial. */
export function cone({ x, y, z, radius, height, segments = 7 }: { x: number; y: number; z: number; radius: number; height: number; segments?: number }, finish: Finish): Piece {
  return { geometry: new ConeGeometry(radius, height, segments).translate(x, y + height / 2, z), finish };
}
