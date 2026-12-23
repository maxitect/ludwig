"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { type RefCallback, type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, type CanvasTexture, type Group, LessDepth, Sphere, Vector3 } from "three";
import { PULLS_TO_FREE } from "@/config/desk-fastening";
import { JAM_SIT, jamAt, type JamPose, jamRest, LABEL_OUT } from "./jam-motion";
import type { Palette } from "./palette";
import { paperRamp, useDisposeAll } from "./props";
import { KEY_LIGHT } from "./room";
import { useShadowDirty } from "./shadow-gate";
import { LABEL, tornAt } from "./torn-label";

/** A jammed drawer: the pulls it has had, and the torn label caught in the gap over it, which the last one frees. */
export type Jam = {
  pulls: number;
  /** Counts the presses on this drawer, one pull each; 0 while another place was pressed last. */
  presses: number;
  label?: CanvasTexture;
  /** The label hanging free, face out as a card lies face up, for the hero to take from and to place its anchor. */
  labelRef?: RefCallback<Group>;
  /** A press on the freed label; without it the press goes to the drawer. */
  onTake?: () => void;
};

type Pull = { at: number; from: JamPose };

/**
 * Sits a drawer crooked and hauls it on each pull. Returns `sit`, to run in the drawer's own frame callback: it moves
 * `node` from the drawer's square place `at` and says whether it is still moving. `pull` is when and from where the last
 * pull began, for the label to move with it, and `pose` how the drawer stands.
 */
export function useJam(jam: Jam | undefined, at: readonly [number, number, number], width: number) {
  const invalidate = useThree((state) => state.invalidate);
  const pull = useRef<Pull>({ at: -Infinity, from: jamRest(0) });
  const pose = useRef<JamPose>(jamRest(jam?.pulls ?? 0));
  const seen = useRef(jam?.presses ?? 0);
  const [pulls, presses] = [jam?.pulls ?? 0, jam?.presses ?? 0];
  useLayoutEffect(() => {
    if (presses === seen.current) return;
    seen.current = presses;
    if (presses === 0) return;
    pull.current = { at: performance.now(), from: { ...pose.current } };
    invalidate();
  }, [presses, invalidate]);
  const sit = (node: Group) => {
    const now = pose.current;
    const moving = seen.current === presses && jamAt(pulls, (performance.now() - pull.current.at) / 1000, pull.current.from, now);
    const turn = JAM_SIT.yaw + now.rack;
    node.position.set(at[0], at[1] - (width / 2) * Math.sin(JAM_SIT.roll) + JAM_SIT.clear, at[2] + JAM_SIT.out + now.slide + (width / 2) * (Math.sin(turn) - Math.sin(JAM_SIT.yaw)));
    node.rotation.set(0, turn, JAM_SIT.roll - now.knock);
    return moving;
  };
  return { sit, pull, pose };
}

const COLUMNS = 34;
const ROWS = 14;
const STEP = 0.001;
/** Where along the paper it starts to turn over the drawer's top edge, behind the face, and the length it turns in. */
const EDGE = { from: -0.003, over: 0.012 } as const;

/**
 * The label as one bent sheet: `face` its printed side, `body` its back and its thickness, `lines` its ink outline on both
 * sides. Every vertex keeps where it lies on the sheet, so a pull only slides the sheet along its bend.
 */
function sheetParts() {
  const across = COLUMNS + 1;
  const count = across * (ROWS + 1);
  const on = new Float32Array(count * 2);
  const uv = new Float32Array(count * 2);
  for (let j = 0; j <= ROWS; j++) {
    for (let i = 0; i <= COLUMNS; i++) {
      const u = i / COLUMNS;
      const torn = tornAt(u);
      const along = torn + (LABEL.length - torn) * (j / ROWS);
      const at = (j * across + i) * 2;
      on.set([(u - 0.5) * LABEL.width, along], at);
      uv.set([u, along / LABEL.length], at);
    }
  }
  const faces: number[] = [];
  const backs: number[] = [];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLUMNS; i++) {
      const [a, b, c, d] = [j * across + i, j * across + i + 1, (j + 1) * across + i + 1, (j + 1) * across + i];
      faces.push(a, b, c, a, c, d);
      backs.push(a + count, c + count, b + count, a + count, d + count, c + count);
    }
  }
  const rim = [
    ...Array.from({ length: COLUMNS }, (_, i) => i),
    ...Array.from({ length: ROWS }, (_, j) => j * across + COLUMNS),
    ...Array.from({ length: COLUMNS }, (_, i) => ROWS * across + COLUMNS - i),
    ...Array.from({ length: ROWS }, (_, j) => (ROWS - j) * across),
  ];
  const outline: number[] = [];
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    backs.push(a, a + count, b, b, a + count, b + count);
    outline.push(a, b, a + count, b + count);
  });
  const position = new BufferAttribute(new Float32Array(count * 6), 3);
  const normal = new BufferAttribute(new Float32Array(count * 6), 3);
  const sphere = new Sphere(new Vector3(0, -0.03, 0.01), 0.09);
  const part = (index: number[]) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setIndex(index);
    geometry.boundingSphere = sphere.clone();
    return geometry;
  };
  const [face, body, lines] = [part(faces), part(backs), part(outline)];
  face.setAttribute("normal", normal);
  body.setAttribute("normal", normal);
  const both = new Float32Array(count * 4);
  both.set(uv);
  both.set(uv, count * 2);
  face.setAttribute("uv", new BufferAttribute(both, 2));
  return { on, count, position, normal, face, body, lines };
}

/** The sheet lying flat and square, its middle at the origin and its face towards +z. */
function flatParts() {
  const parts = sheetParts();
  for (let i = 0; i < parts.count; i++) place(parts, i, parts.on[i * 2], parts.on[i * 2 + 1] - LABEL.length / 2, 0, 0, 1);
  for (const { boundingSphere } of [parts.face, parts.body, parts.lines]) boundingSphere?.set(new Vector3(), 0.09);
  return parts;
}

type SheetParts = ReturnType<typeof sheetParts>;

function place(parts: SheetParts, i: number, x: number, y: number, z: number, ny: number, nz: number) {
  const { count, position, normal } = parts;
  const t = LABEL.thickness;
  position.setXYZ(i, x, y, z);
  position.setXYZ(i + count, x, y - ny * t, z - nz * t);
  normal.setXYZ(i, 0, ny, nz);
  normal.setXYZ(i + count, 0, -ny, -nz);
}

/** The bend in profile: height, reach and the sheet's downward turn at each millimetre from `EDGE.from`. */
const SAMPLES = 90;
const bend = { y: new Float32Array(SAMPLES), z: new Float32Array(SAMPLES), turn: new Float32Array(SAMPLES) };

const sampled = (list: Float32Array, at: number) => {
  const low = Math.floor(at);
  return list[low] + (list[low + 1] - list[low]) * (at - low);
};

/** Bends the profile over the drawer's top edge to `sag` radians, its free end curling back up by `curl`. */
function bendTo(sag: number, curl: number) {
  let y = LABEL.thickness + 0.0004;
  let z: number = EDGE.from;
  for (let i = 0; i < SAMPLES; i++) {
    const past = i * STEP;
    const u = Math.min(1, past / EDGE.over);
    const turn = sag * u * u * (3 - 2 * u) - curl * (Math.max(0, past - EDGE.over) / 0.05) ** 2;
    bend.y[i] = y;
    bend.z[i] = z;
    bend.turn[i] = turn;
    y -= Math.sin(turn) * STEP;
    z += Math.cos(turn) * STEP;
  }
}

const RAD = Math.PI / 180;
const FREE = LABEL_OUT[PULLS_TO_FREE];
/** Caught, the sheet is folded over the edge and askew; hanging free it falls nearly plumb and nearly square. */
const sagOf = (out: number) => (68 + 17 * ((out - LABEL_OUT[0]) / (FREE - LABEL_OUT[0]))) * RAD;
const skewOf = (out: number) => (13 - 16 * ((out - LABEL_OUT[0]) / (FREE - LABEL_OUT[0]))) * RAD;

function hang(parts: SheetParts, out: number, swing: number) {
  bendTo(sagOf(out) - swing, 16 * RAD);
  const skew = skewOf(out);
  const cos = Math.cos(skew);
  const sin = Math.sin(skew);
  for (let i = 0; i < parts.count; i++) {
    const across = parts.on[i * 2];
    const past = out - parts.on[i * 2 + 1];
    const x = across * cos - past * sin;
    const along = (past * cos + across * sin - EDGE.from) / STEP;
    if (along <= 0) {
      place(parts, i, x, LABEL.thickness + 0.0004, EDGE.from + along * STEP, 1, 0);
      continue;
    }
    const at = Math.min(SAMPLES - 1.001, along);
    const turn = sampled(bend.turn, at);
    place(parts, i, x, sampled(bend.y, at), sampled(bend.z, at), Math.cos(turn), Math.sin(turn));
  }
  parts.position.needsUpdate = true;
  parts.normal.needsUpdate = true;
}

/** The strength of the label's shadow on the wood, about the wood ramp's shaded band (as the key's). */
const CAST = 0.42;
const SLOPE = KEY_LIGHT[1] / KEY_LIGHT[2];
const noHit = () => null;

/** The hard shadow on a crooked front of something `width` wide standing `out` from it between `top` and `bottom`, drawn as a shape: askew, the shadow map's rows break its edge into steps. */
export function CrookedCast({ palette, width, top, bottom, out }: { palette: Palette; width: number; top: number; bottom: number; out: number }) {
  const foot = bottom - out * SLOPE;
  return (
    <mesh position={[0, (top + foot) / 2, 0.0002]} renderOrder={1} raycast={noHit}>
      <planeGeometry args={[width, top - foot]} />
      <meshBasicMaterial color={palette.line} transparent opacity={CAST} depthFunc={LessDepth} />
    </mesh>
  );
}

/** The printed side's triangles again, for the shadow they throw. */
function castParts(parts: SheetParts) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(parts.count * 3), 3));
  geometry.setIndex(parts.face.index);
  geometry.boundingSphere = parts.face.boundingSphere;
  return geometry;
}

/**
 * Throws the sheet's hard shadow onto the drawer's front (z = 0, `face` tall) along the key light: a point `z` out falls `z`
 * times the light's slope below itself. Drawn as a shape, as the key's is: the shadow map is too coarse for the tear.
 */
function shade(parts: SheetParts, cast: BufferGeometry, face: number) {
  const { count, position } = parts;
  const onto = cast.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < count; i++) {
    const fallen = position.getY(i) - Math.max(0, position.getZ(i)) * SLOPE;
    onto.setXYZ(i, position.getX(i), Math.min(-0.002, Math.max(0.002 - face, fallen)), 0);
  }
  onto.needsUpdate = true;
}

function Sheet({ parts, palette, texture }: { parts: SheetParts; palette: Palette; texture?: CanvasTexture }) {
  return (
    <>
      <mesh geometry={parts.face}>
        {texture ? <meshToonMaterial key="printed" map={texture} gradientMap={paperRamp()} /> : <meshToonMaterial key="bare" color={palette.sheetShade} gradientMap={paperRamp()} />}
      </mesh>
      <mesh geometry={parts.body}>
        <meshToonMaterial color={palette.sheet} gradientMap={paperRamp()} />
      </mesh>
      <lineSegments geometry={parts.lines}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
    </>
  );
}

/** Frees a sheet's geometries when its component unmounts. */
function useFreed({ face, body, lines }: SheetParts) {
  useDisposeAll(useMemo(() => ({ face, body, lines }), [face, body, lines]));
}

/**
 * The torn label in the gap over a jammed drawer, inside the drawer's group: `at` is where the gap's edge is, on the
 * front's top edge. It is folded over that edge by its own weight, comes out further on each pull, and once free
 * hangs down the front to be taken. Until then a press on it is a press on the drawer.
 */
export function JamLabel({ jam, pull, palette, at, face, scale = 1 }: { jam: Jam; pull: RefObject<Pull>; palette: Palette; at: readonly [number, number, number]; /** The front's height, down which the label's shadow falls. */ face: number; scale?: number }) {
  const parts = useMemo(() => sheetParts(), []);
  const cast = useMemo(() => castParts(parts), [parts]);
  useFreed(parts);
  useEffect(() => () => cast.dispose(), [cast]);
  const pose = useMemo(() => jamRest(0), []);
  const shown = useRef(NaN);
  const moved = useShadowDirty();
  const free = jam.pulls >= PULLS_TO_FREE;
  const { pulls, onTake } = jam;
  useFrame(() => {
    const { at: began, from } = pull.current;
    const moving = jamAt(pulls, (performance.now() - began) / 1000, from, pose);
    if (!moving && shown.current === pose.label) return;
    hang(parts, pose.label, pose.swing);
    shade(parts, cast, face / scale);
    shown.current = moving ? NaN : pose.label;
    moved();
  });
  /** Where the free label hangs: its middle, turned as a card lies, face up and its head away. */
  const rest = useMemo(() => {
    bendTo(sagOf(FREE), 16 * RAD);
    const middle = Math.round((FREE - LABEL.length / 2 - EDGE.from) / STEP);
    return { position: [0, bend.y[middle], bend.z[middle]] as const, turn: bend.turn[middle] };
  }, []);
  const [y, z] = [rest.position[1], rest.position[2]];
  const [cos, sin] = [Math.cos(rest.turn), Math.sin(rest.turn)];
  return (
    <group position={at as [number, number, number]} scale={scale}>
      <group
        ref={free ? jam.labelRef : undefined}
        position={[0, y, z]}
        rotation={[rest.turn, 0, 0]}
        onClick={
          free && onTake
            ? (event: ThreeEvent<MouseEvent>) => {
                event.stopPropagation();
                if (event.delta <= 6) onTake();
              }
            : undefined
        }
      >
        <group position={[0, -(y * cos + z * sin), -(z * cos - y * sin)]} rotation={[-rest.turn, 0, 0]}>
          <Sheet parts={parts} palette={palette} texture={jam.label} />
          <mesh geometry={cast} position={[0, 0, 0.0002]} renderOrder={1} raycast={noHit}>
            <meshBasicMaterial color={palette.line} transparent opacity={CAST} depthFunc={LessDepth} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** The label held up flat and square, its middle at the origin and its face towards +z, `width` wide; `shadow` draws its shape alone, as a hard cast. */
export function FlatLabel({ palette, texture, width, shadow = false }: { palette: Palette; texture?: CanvasTexture; width: number; shadow?: boolean }) {
  const parts = useMemo(() => flatParts(), []);
  useFreed(parts);
  return (
    <group scale={width / LABEL.width}>
      {shadow ? (
        <mesh geometry={parts.face} raycast={noHit}>
          <meshBasicMaterial color={palette.cast} transparent opacity={palette.castOpacity} />
        </mesh>
      ) : (
        <Sheet parts={parts} palette={palette} texture={texture} />
      )}
    </group>
  );
}
