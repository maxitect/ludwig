"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  CylinderGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  LessDepth,
  type Group,
  type Material,
  Path,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three";
import { type Jam, JamLabel, useJam } from "./desk-jam";
import { Merged } from "./merged";
import { copyOf, edgesOf, roundedBox } from "./shapes";
import type { Palette } from "./palette";
import { Inked, OUTLINE_PX, turnedRamp, useHull } from "./props";
import { KEY_LIGHT } from "./room";
import { AXIS, grainUV } from "./wood";
import { useZoom } from "./zoom";

/**
 * A Danish mid-century writing desk after the reference, in metres. The top floats over a shadow gap; two pedestals of
 * three inset drawers hang from it, proud of a recessed modesty panel; each pedestal stands on a raked, tapered pair of
 * square legs joined by a stretcher.
 */
export const DESK = {
  height: 0.72,
  top: { width: 1.4, depth: 0.7, thickness: 0.032, radius: 0.005 },
  gap: 0.03,
  rail: { inset: 0.085, width: 1.24, depth: 0.5 },
  pedestal: { width: 0.42, height: 0.28, depth: 0.6, end: 0.045, front: 0.03, panel: 0.018 },
  drawer: { gap: 0.003, front: 0.018, length: 0.5, side: 0.011, open: 0.3 },
  pull: { width: 0.12, height: 0.024, rise: 0.004 },
  escutcheon: { width: 0.015, height: 0.026, from: 0.127 },
  modesty: { recess: 0.045, bottom: 0.405, thickness: 0.018 },
  leg: { top: 0.082, foot: 0.04, inset: 0.1, rake: (7 * Math.PI) / 180, splay: (2.5 * Math.PI) / 180 },
  stretcher: { height: 0.14, width: 0.026, depth: 0.042 },
} as const;

const T = DESK.top;
const P = DESK.pedestal;
const D = DESK.drawer;
/** Derived heights and planes. */
export const PLANES = {
  topY: DESK.height,
  underTop: DESK.height - T.thickness,
  pedestalTop: DESK.height - T.thickness - DESK.gap,
  pedestalBottom: DESK.height - T.thickness - DESK.gap - P.height,
  front: T.depth / 2 - P.front,
  back: T.depth / 2 - P.front - P.depth,
  pedestalX: T.width / 2 - P.end - P.width / 2,
} as const;

/** The drawer opening inside one pedestal, and each front's height. */
const OPENING = { width: P.width - 2 * P.panel, height: P.height - 2 * P.panel } as const;
const FRONT = {
  width: OPENING.width - 2 * D.gap,
  height: (OPENING.height - 4 * D.gap) / 3,
} as const;

/** Where a drawer's front face sits in desk space, its centre: `side` -1 is the left pedestal, `row` 0 the top drawer. */
export function drawerAt(side: 1 | -1, row: number) {
  return [
    side * PLANES.pedestalX,
    PLANES.pedestalTop - P.panel - D.gap - FRONT.height / 2 - row * (FRONT.height + D.gap),
    PLANES.front,
  ] as const;
}

/** Inside a drawer, from the centre of its front face: the floor's height, the clear width and where the box begins. */
export const DRAWER_INSIDE = {
  floor: -FRONT.height / 2 + 0.012,
  width: FRONT.width - 0.024 - 2 * D.side,
  front: -D.front - D.side,
  frontHeight: FRONT.height,
  frontWidth: FRONT.width,
} as const;

/**
 * What one drawer carries beyond its wood: a lock on a top drawer (`locked` leaves its keyhole empty, `keyed` leaves the
 * key in it), a jam that sits it crooked and gives on each pull, a counter that rattles it once per change, a press
 * handler and the things lying inside it.
 */
export type DrawerDressing = {
  lock?: "locked" | "keyed";
  jam?: Jam;
  rattle?: number;
  onPress?: (event: ThreeEvent<MouseEvent>) => void;
  onHover?: (on: boolean) => void;
  contents?: ReactNode;
};

export const Kit = createContext<{ wood: [Material, Material]; palette: Palette } | null>(null);

function useKit() {
  const kit = useContext(Kit);
  if (!kit) throw new Error("desk parts need a Kit");
  return kit;
}

/** Frees a geometry this component built when it is replaced or the component unmounts. */
function useDispose(geometry: BufferGeometry | undefined) {
  useEffect(() => () => geometry?.dispose(), [geometry]);
}

const rounded = (w: number, h: number, d: number, r = 0.003) => roundedBox(w, h, d, 2, r);

/** Hairline creases for a rounded box: the box's own edges, pulled in to sit just proud of the rounded corner. */
const creaseBox = (w: number, h: number, d: number, r = 0.003) =>
  copyOf(`crease:${w},${h},${d},${r}`, () => new EdgesGeometry(new BoxGeometry(w - r, h - r, d - r)));

/** A square post tapering from `top` to `foot` over `length`, hanging down from y = 0, built once per size. */
export const taperedPost = (top: number, foot: number, length: number, r: number, rounded = true) =>
  copyOf(`post:${top},${foot},${length},${r},${rounded}`, () => buildPost(top, foot, length, r, rounded));

function buildPost(top: number, foot: number, length: number, r: number, rounded: boolean) {
  const geometry = rounded ? roundedBox(top, length, top, 2, r) : new BoxGeometry(top - r, length, top - r);
  geometry.translate(0, -length / 2, 0);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const t = -position.getY(i) / length;
    const s = 1 + (foot / top - 1) * t;
    position.setXYZ(i, position.getX(i) * s, position.getY(i), position.getZ(i) * s);
  }
  geometry.computeVertexNormals();
  return geometry;
}

type PartProps = {
  geometry: BufferGeometry;
  /** The shape the hull is grown from when `geometry` is a re-mapped copy of it (`grainUV`): copies of one shape share it. */
  outline?: BufferGeometry;
  crease?: BufferGeometry;
  hull?: boolean;
  floor?: number;
  receive?: boolean;
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
};

/** One wooden part: grain-mapped, with an optional 2 px ink hull and hairline creases. */
export function Part({ geometry, outline = geometry, crease, hull = true, floor, receive = true, position, rotation }: PartProps) {
  const { wood, palette } = useKit();
  const shell = useHull(hull ? outline : null, OUTLINE_PX / useZoom(), floor);
  return (
    <group position={position as [number, number, number]} rotation={rotation as [number, number, number]}>
      <mesh geometry={geometry} material={wood} castShadow receiveShadow={receive} />
      {crease && (
        <lineSegments geometry={crease}>
          <lineBasicMaterial color={palette.line} />
        </lineSegments>
      )}
      {shell && (
        <mesh geometry={shell}>
          <meshBasicMaterial color={palette.line} side={BackSide} />
        </mesh>
      )}
    </group>
  );
}

/** A box part, grain along `grain`, placed at `at` in desk space so its figure continues from its neighbours'. */
export function Board({
  size,
  at,
  grain,
  shift,
  r = 0.003,
  hull = true,
  crease = true,
  receive = true,
}: {
  size: readonly [number, number, number];
  at: readonly [number, number, number];
  grain: keyof typeof AXIS;
  shift?: readonly number[];
  r?: number;
  hull?: boolean;
  crease?: boolean;
  receive?: boolean;
}) {
  const [w, h, d] = size;
  const [x, y, z] = at;
  const [su, sv] = shift ?? [0, 0];
  const shape = useMemo(() => rounded(w, h, d, r), [w, h, d, r]);
  const geometry = useMemo(
    () => grainUV(shape, AXIS[grain], { origin: [x, y, z], shift: [su, sv] }),
    [shape, grain, x, y, z, su, sv],
  );
  const lines = useMemo(() => (crease ? creaseBox(w, h, d, r) : undefined), [crease, w, h, d, r]);
  useDispose(shape);
  useDispose(geometry);
  useDispose(lines);
  return <Part geometry={geometry} outline={shape} crease={lines} hull={hull} receive={receive} position={at} />;
}

const stadium = (path: Path, width: number, height: number, cy: number) => {
  const r = height / 2;
  const half = width / 2 - r;
  path.moveTo(-half, cy - r);
  path.lineTo(half, cy - r);
  path.absarc(half, cy, r, -Math.PI / 2, Math.PI / 2, false);
  path.lineTo(-half, cy + r);
  path.absarc(-half, cy, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  return path;
};

const BEVEL = 0.0025;
/** The longest step a slide takes in one frame: the demand loop's first frame after a rest reports the whole rest as its delta, which would snap the drawer open. */
export const MAX_STEP = 1 / 30;

/** A drawer front: a slab with rounded edges and a routed oval finger pull cut into it, front face at z = 0. */
function frontGeometry() {
  const { width: w, height: h } = FRONT;
  const shape = new Shape();
  shape.moveTo(-w / 2 + BEVEL, -h / 2 + BEVEL);
  shape.lineTo(w / 2 - BEVEL, -h / 2 + BEVEL);
  shape.lineTo(w / 2 - BEVEL, h / 2 - BEVEL);
  shape.lineTo(-w / 2 + BEVEL, h / 2 - BEVEL);
  shape.closePath();
  shape.holes.push(stadium(new Path(), DESK.pull.width + 2 * BEVEL, DESK.pull.height + 2 * BEVEL, DESK.pull.rise));
  const depth = D.front - 2 * BEVEL;
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geometry.translate(0, 0, -(depth + BEVEL));
  return geometry;
}

/** The pull's routed floor and walls show through the hole; the floor sits at the front's back face. */
function pullFloorGeometry() {
  return new BoxGeometry(DESK.pull.width + 0.01, DESK.pull.height + 0.01, 0.004).translate(0, DESK.pull.rise, -D.front - 0.002 + 0.0005);
}

export function escutcheonGeometry() {
  const { width: w, height: h } = DESK.escutcheon;
  const shape = new Shape();
  const r = w / 2;
  shape.moveTo(-w / 2, -h / 2 + r);
  shape.absarc(0, -h / 2 + r, r, Math.PI, 0, false);
  shape.lineTo(w / 2, h / 2 - r);
  shape.absarc(0, h / 2 - r, r, 0, Math.PI, false);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.0008, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 16 });
}

/** The keyhole's round, above the escutcheon's centre, where a key's pipe goes in; and the plate's face, in front of its back. */
export const KEYHOLE_ROUND = 0.0035;
export const PLATE_FACE = 0.0014;

export function keyholeGeometry() {
  const shape = new Shape();
  shape.absarc(0, KEYHOLE_ROUND, 0.0023, -Math.PI / 2 + 0.6, (3 * Math.PI) / 2 - 0.6, false);
  shape.lineTo(-0.0019, -0.007);
  shape.lineTo(0.0019, -0.007);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.0003, bevelEnabled: false, curveSegments: 16 });
}


/** Marks a group that moves, so `Merged` leaves it as it is. */
export const LIVE = { live: true };

export const RATTLE = { seconds: 0.4, travel: 0.006, shakes: 3 } as const;

/** Where the torn label shows over a jammed front, from its middle: over the end that hangs low, clear of the pull. */
const LABEL_X = -0.124;

/** A drawer: front, pull, escutcheon (`keyhole` gives its side), and a box behind with sides, back and bottom. */
function Drawer({
  at,
  keyhole,
  open,
  dressing,
}: {
  at: readonly [number, number, number];
  keyhole?: 1 | -1;
  open: number;
  dressing?: DrawerDressing;
}) {
  const { palette } = useKit();
  const { width: w, height: h } = FRONT;
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const [x, y, z] = at;
  const front = useMemo(() => grainUV(frontGeometry(), AXIS.y, { origin: [x, y, z] }), [x, y, z]);
  const pullFloor = useMemo(() => grainUV(pullFloorGeometry(), AXIS.y, { origin: [x, y, z] }), [x, y, z]);
  const plate = useMemo(() => escutcheonGeometry(), []);
  const key = useMemo(() => keyholeGeometry(), []);
  useDispose(front);
  useDispose(pullFloor);
  useDispose(plate);
  useDispose(key);
  const boxH = h - 0.016;
  const boxY = -h / 2 + 0.006 + boxH / 2;
  const target = open * D.open;
  const shown = useRef(target);
  const rattle = dressing?.rattle ?? 0;
  const rattled = useRef({ count: rattle, at: -Infinity });
  const jam = dressing?.jam;
  const { sit, pull } = useJam(jam, at, w);
  useEffect(() => invalidate(), [target, invalidate]);
  useEffect(() => {
    if (rattle === rattled.current.count) return;
    rattled.current = { count: rattle, at: performance.now() };
    invalidate();
  }, [rattle, invalidate]);
  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    if (jam) {
      if (sit(node)) invalidate();
      return;
    }
    const next = shown.current + (target - shown.current) * Math.min(1, Math.min(delta, MAX_STEP) * 9);
    shown.current = Math.abs(target - next) < 0.0005 ? target : next;
    const t = (performance.now() - rattled.current.at) / 1000 / RATTLE.seconds;
    const shake = t >= 0 && t < 1 ? RATTLE.travel * Math.abs(Math.sin(t * Math.PI * RATTLE.shakes)) * (1 - t) : 0;
    node.position.z = at[2] + shown.current + shake;
    if (shown.current !== target || shake !== 0) invalidate();
  });
  const side = (x: number) => [x, boxY, -D.front - D.length / 2] as const;
  return (
    <group ref={group} position={at as [number, number, number]} userData={LIVE}>
      <group
        onClick={dressing?.onPress}
        onPointerOver={
          dressing?.onHover &&
          ((event) => {
            event.stopPropagation();
            dressing.onHover?.(true);
          })
        }
        onPointerOut={dressing?.onHover && (() => dressing.onHover?.(false))}
      >
        <Part geometry={front} />
        <Part geometry={pullFloor} hull={false} />
        {jam && <JamLabel jam={jam} pull={pull} palette={palette} at={[LABEL_X, h / 2, 0]} face={h} />}
      </group>
      <Merged>
        <Board size={[D.side, boxH, D.length]} at={side(-w / 2 + 0.012 + D.side / 2)} grain="z" crease={false} />
        <Board size={[D.side, boxH, D.length]} at={side(w / 2 - 0.012 - D.side / 2)} grain="z" crease={false} />
        <Board size={[w - 0.024 - 2 * D.side, boxH, D.side]} at={[0, boxY, -D.front - D.length + D.side / 2]} grain="x" crease={false} />
        <Board size={[w - 0.024, 0.006, D.length]} at={[0, boxY - boxH / 2 + 0.003, -D.front - D.length / 2]} grain="x" crease={false} hull={false} />
      </Merged>
      {keyhole && (
        <group position={[keyhole * DESK.escutcheon.from, h / 2 - 0.024, 0.0006]}>
          <Inked geometry={plate} colour={palette.sheetShade} line={palette.line} receive={false} cast={false} />
          <mesh geometry={key} position={[0, 0, 0.0021]}>
            <meshBasicMaterial color={palette.line} />
          </mesh>
          {dressing?.lock === "keyed" && (
            <group position={[0, KEYHOLE_ROUND, PLATE_FACE]}>
              <Key palette={palette} />
            </group>
          )}
        </group>
      )}
      {dressing?.contents}
    </group>
  );
}

/**
 * A nickel drawer key left in an unlocked lock, in metres from the keyhole's round: the pipe comes straight out of the
 * keyhole towards the player, a shoulder stops it, and the flat oval bow (pierced for a ring) is turned a quarter from
 * the slot, lying level as a key does once it has opened the lock. The bit is inside the lock.
 */
const KEY = {
  pipe: 0.0024,
  reach: 0.0075,
  shoulder: 0.0036,
  collar: 0.0016,
  bow: { width: 0.0215, length: 0.018, thickness: 0.0022, neck: 0.0027, hole: 0.0046, bevel: 0.0004 },
} as const;

/** The strength of the key's shadow on the wood and plate, about the toon ramp's shaded band. */
const KEY_SHADOW = 0.42;

/** Where the bow starts along the pipe, overlapping the shoulder so the joint closes. */
const BOW_FROM = KEY.reach + KEY.collar - 0.0004;

/** The bow's outline: its neck at v = 0 and its far end towards +v. */
function bowShape() {
  const { width, length, neck, hole } = KEY.bow;
  const [rx, ry] = [width / 2, length / 2];
  const centre = ry + 0.0035;
  const meet = Math.acos(neck / 2 / rx);
  const shape = new Shape();
  shape.moveTo(-neck / 2, 0);
  shape.lineTo(neck / 2, 0);
  shape.absellipse(0, centre, rx, ry, -meet, Math.PI + meet, false, 0);
  shape.lineTo(-neck / 2, 0);
  shape.holes.push(new Path().absarc(0, centre, hole, 0, Math.PI * 2, true));
  return shape;
}

/** A stamped line around the bow's top face, just inside its edge. */
function bowGroove() {
  const { width, length, thickness } = KEY.bow;
  const [rx, ry] = [width / 2 - 0.0014, length / 2 - 0.0014];
  const centre = length / 2 + 0.0035;
  const points = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return new Vector3(rx * Math.cos(a), thickness / 2 + 0.00003, BOW_FROM + centre + ry * Math.sin(a));
  });
  return new BufferGeometry().setFromPoints(points);
}

/** The bow as a flat plate in the xz plane, starting at `BOW_FROM` and reaching towards +z. */
function bowGeometry() {
  const { thickness, bevel } = KEY.bow;
  return new ExtrudeGeometry(bowShape(), {
    depth: thickness - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 40,
  })
    .translate(0, 0, -thickness / 2 + bevel)
    .rotateX(Math.PI / 2)
    .translate(0, 0, BOW_FROM);
}

/**
 * The key's hard shadow on the plate and the drawer front (z = 0), cast down along the key light: a point `z` out from
 * the face falls `z` times the light's slope below itself. Drawn as a shape, since the shadow map is too coarse for a
 * part this small and breaks it into blocks.
 */
function keyShadowGeometry() {
  const slope = KEY_LIGHT[1] / KEY_LIGHT[2];
  const { thickness } = KEY.bow;
  const bow = new ShapeGeometry(bowShape(), 40);
  const position = bow.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    position.setY(i, thickness / 2 - (BOW_FROM + position.getY(i)) * slope);
  }
  const stem = (radius: number, from: number, to: number) => {
    const [top, bottom] = [-from * slope, -to * slope];
    const shape = new Shape();
    shape.absarc(0, top, radius, 0, Math.PI, false);
    shape.absarc(0, bottom, radius, Math.PI, Math.PI * 2, false);
    shape.closePath();
    return new ShapeGeometry(shape, 16);
  };
  return [bow, stem(KEY.pipe, 0, KEY.reach), stem(KEY.shoulder, KEY.reach, KEY.reach + KEY.collar)];
}

export function Key({ palette }: { palette: Palette }) {
  const parts = useMemo(() => {
    const along = (geometry: BufferGeometry, from: number, length: number) =>
      geometry.rotateX(Math.PI / 2).translate(0, 0, from + length / 2);
    return {
      pipe: along(new CylinderGeometry(KEY.pipe, KEY.pipe, KEY.reach, 24), 0, KEY.reach),
      collar: along(new CylinderGeometry(KEY.shoulder, KEY.shoulder, KEY.collar, 24), KEY.reach, KEY.collar),
      bow: bowGeometry(),
      groove: bowGroove(),
    };
  }, []);
  const shadow = useMemo(() => keyShadowGeometry(), []);
  useEffect(() => () => Object.values(parts).forEach((geometry) => geometry.dispose()), [parts]);
  useEffect(() => () => shadow.forEach((geometry) => geometry.dispose()), [shadow]);
  const common = { colour: palette.sheetShade, line: palette.line, receive: false, cast: false, ramp: turnedRamp() };
  return (
    <group>
      {/* One plane, depth-tested strictly, so where the parts' shadows overlap they darken once. */}
      <group position={[0, 0, 0.0002]}>
        {shadow.map((geometry) => (
          <mesh key={geometry.uuid} geometry={geometry} renderOrder={1}>
            <meshBasicMaterial color={palette.line} transparent opacity={KEY_SHADOW} depthFunc={LessDepth} side={DoubleSide} />
          </mesh>
        ))}
      </group>
      <Inked {...common} geometry={parts.pipe} outline="hull" />
      <Inked {...common} geometry={parts.collar} outline="hull" />
      <Inked {...common} geometry={parts.bow} />
      <lineLoop geometry={parts.groove}>
        <lineBasicMaterial color={palette.line} />
      </lineLoop>
    </group>
  );
}

/** One pedestal: a five-board case, a dark cavity behind the drawers (the gaps read as ink), three drawers. `side` is -1 left, 1 right. */
function Pedestal({
  side,
  open,
  dressing,
}: {
  side: 1 | -1;
  open: number | null;
  dressing?: (side: 1 | -1, row: number) => DrawerDressing | undefined;
}) {
  const { palette } = useKit();
  const x = side * PLANES.pedestalX;
  const top = PLANES.pedestalTop;
  const zc = PLANES.front - P.depth / 2;
  const c = P.panel;
  const shift = useMemo(() => [side * 0.31, 0.17], [side]);
  const voidDepth = P.depth - D.front - c - 0.004;
  return (
    <group>
      <Board size={[P.width, c, P.depth]} at={[x, top - c / 2, zc]} grain="x" shift={shift} />
      <Board size={[P.width, c, P.depth]} at={[x, top - P.height + c / 2, zc]} grain="x" shift={shift} />
      <Board size={[c, P.height - 2 * c, P.depth]} at={[x - P.width / 2 + c / 2, top - P.height / 2, zc]} grain="z" shift={shift} />
      <Board size={[c, P.height - 2 * c, P.depth]} at={[x + P.width / 2 - c / 2, top - P.height / 2, zc]} grain="z" shift={shift} />
      <Board size={[P.width - 2 * c, P.height - 2 * c, c]} at={[x, top - P.height / 2, PLANES.back + c / 2]} grain="x" hull={false} crease={false} />
      <mesh position={[x, top - P.height / 2, PLANES.front - D.front - 0.002 - voidDepth / 2]}>
        <boxGeometry args={[OPENING.width, OPENING.height, voidDepth]} />
        <meshBasicMaterial color={palette.line} />
      </mesh>
      {[0, 1, 2].map((row) => {
        const dressed = dressing?.(side, row);
        /** Freed, a jammed drawer is mounted anew, so it stands square. */
        return (
          <Drawer
            key={dressed?.jam ? `jam${row}` : row}
            at={drawerAt(side, row)}
            keyhole={row === 0 ? (-side as 1 | -1) : undefined}
            open={open === row ? 1 : 0}
            dressing={dressed}
          />
        );
      })}
    </group>
  );
}

/** A leg and its partner joined by a stretcher, under one pedestal. Front legs rake forward, rear legs back, both splay out. Legs do not receive shadows: the pedestal's hard shadow cut each leg into two tones. */
function LegPair({ side }: { side: 1 | -1 }) {
  const L = DESK.leg;
  const x = side * PLANES.pedestalX;
  const y = PLANES.pedestalBottom;
  const length = y / (Math.cos(L.rake) * Math.cos(L.splay));
  const crease = useMemo(() => {
    const post = taperedPost(L.top - 0.002, L.foot - 0.002, length, 0, false);
    const edges = edgesOf(post, 1);
    post.dispose();
    return edges;
  }, [L.top, L.foot, length]);
  const post = useMemo(() => taperedPost(L.top, L.foot, length, 0.004), [L.top, L.foot, length]);
  const legs = useMemo(
    () =>
      ([1, -1] as const).map((end) => {
        const at = [x, y, end === 1 ? PLANES.front - L.inset : PLANES.back + L.inset] as const;
        return {
          end,
          at,
          rotation: [-end * L.rake, 0, side * L.splay] as const,
          geometry: grainUV(post, AXIS.y, { origin: at, shift: [0.2 * side, 0.4] }),
        };
      }),
    [post, L.inset, L.rake, L.splay, x, y, side],
  );
  useDispose(post);
  useEffect(() => () => legs.forEach(({ geometry }) => geometry.dispose()), [legs]);
  useDispose(crease);
  const S = DESK.stretcher;
  const rise = y - S.height;
  const spread = (PLANES.front - L.inset - (PLANES.back + L.inset)) + 2 * rise * Math.tan(L.rake);
  const stretcherX = x + side * rise * Math.tan(L.splay);
  return (
    <group>
      {legs.map(({ end, at, rotation, geometry }) => (
        <Part key={end} geometry={geometry} outline={post} crease={crease} floor={-length} receive={false} position={at} rotation={rotation} />
      ))}
      <Board
        size={[S.width, S.depth, spread]}
        at={[stretcherX, S.height, (PLANES.front + PLANES.back) / 2]}
        grain="z"
        receive={false}
      />
    </group>
  );
}

/** The whole desk. `open` slides one drawer out: `[pedestal side, row]`; `dressing` adds locks, presses and contents. */
export function MidCenturyDesk({
  palette,
  wood,
  open,
  dressing,
}: {
  palette: Palette;
  wood: [Material, Material];
  open: readonly [side: 1 | -1, row: number] | null;
  dressing?: (side: 1 | -1, row: number) => DrawerDressing | undefined;
}) {
  const kit = useMemo(() => ({ wood, palette }), [wood, palette]);
  const railY = PLANES.underTop - DESK.gap / 2;
  const R = DESK.rail;
  const M = DESK.modesty;
  const panelH = PLANES.pedestalTop - M.bottom;
  const panelW = 2 * (PLANES.pedestalX - P.width / 2);
  return (
    <Kit value={kit}>
      <Board
        size={[T.width, T.thickness, T.depth]}
        at={[0, DESK.height - T.thickness / 2, 0]}
        grain="x"
        r={T.radius}
      />
      <Board
        size={[R.width, DESK.gap + 0.002, R.depth]}
        at={[0, railY, T.depth / 2 - R.inset - R.depth / 2]}
        grain="x"
        hull={false}
        crease={false}
      />
      <Board
        size={[panelW, panelH, M.thickness]}
        at={[0, M.bottom + panelH / 2, PLANES.front - M.recess - M.thickness / 2]}
        grain="y"
        shift={[0.37, 0.05]}
      />
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <Pedestal side={side} open={open && open[0] === side ? open[1] : null} dressing={dressing} />
          <LegPair side={side} />
        </group>
      ))}
    </Kit>
  );
}
