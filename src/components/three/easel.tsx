"use client";

import { useEffect, useMemo } from "react";
import { type CanvasTexture, Euler, LatheGeometry, type Material, Matrix4, Quaternion, Vector2, Vector3 } from "three";
import { roundedBox } from "./shapes";
import { Board, Kit, Part, taperedPost } from "./desk-model";
import type { Shot } from "./frontal";
import type { Palette } from "./palette";
import { Inked, paperRamp, useDisposeAll } from "./props";
import { AXIS, grainUV } from "./wood";

/**
 * The easel and its board, in metres. The board leans back on a ledge between two raked front legs; a third leg props
 * it. The ledge stands 780 mm up (T247 raised it 180 mm, the legs growing at the top) so the plan chest fits under it.
 */
export const EASEL = {
  head: { y: 2.04, z: -0.1, half: 0.085 },
  foot: { z: 0.14, half: 0.4 },
  rear: { head: [0, 1.98, -0.14], foot: [0, 0, -0.62] },
  leg: { top: 0.032, foot: 0.036 },
  ledge: { y: 0.78, width: 0.98, depth: 0.075, height: 0.028 },
  board: { width: 0.86, height: 1.06, thickness: 0.022, border: 0.03 },
  card: { width: 0.36, height: 0.27, gapX: 0.045, gapY: 0.05, stand: 0.003 },
  /** The name board fixed across the front legs under the ledge, and the nickel plate engraved with the player's name. */
  name: { width: 0.68, height: 0.11, thickness: 0.018, plate: { width: 0.5, height: 0.084, thickness: 0.0012 } },
} as const;

/** Cards on one board: two columns by three rows, so a pinned card stays about 130 px wide at 390. */
export const CARDS_PER_BOARD = 6;

/** T217's frontal camera for the easel: pitch 6 degrees, a 40 mm lens, the whole (raised) easel at 0.92 of the frame. */
export const EASEL_SHOT: Shot = { pitch: 6, lens: 40, box: { min: [-0.46, 0, -0.1], max: [0.46, 2.08, 0.2] }, margin: 0.92 };

const { board: B, card: C, ledge: L } = EASEL;
/** The board leans back this far: the front legs' rake. */
const LEAN = Math.atan2(EASEL.foot.z - EASEL.head.z, EASEL.head.y);
const legZ = (y: number) => EASEL.foot.z + (EASEL.head.z - EASEL.foot.z) * (y / EASEL.head.y);
/** The board's centre and turn: its bottom edge stands on the ledge, its back against the front legs. */
export const BOARD_AT = new Vector3(
  0,
  L.y + L.height / 2 + (B.height / 2) * Math.cos(LEAN),
  legZ(L.y + (B.height / 2) * Math.cos(LEAN)) + EASEL.leg.foot / 2 + B.thickness / 2 + 0.004,
);
export const BOARD_TURN = new Quaternion().setFromEuler(new Euler(-LEAN, 0, 0));
const BOARD_MATRIX = new Matrix4().compose(BOARD_AT, BOARD_TURN, new Vector3(1, 1, 1));

/** Card faces stand this far off the board face. */
export const CARD_Z = B.thickness / 2 + C.stand;

/**
 * Where card `index` of `count` is pinned on the board face, in board space: two columns, rows centred on the board,
 * a lone last card centred in its row, each a hair off square.
 */
export function cardSlot(index: number, count: number) {
  const rows = Math.ceil(Math.min(count, CARDS_PER_BOARD) / 2);
  const column = index % 2;
  const row = Math.floor(index / 2);
  const alone = index === count - 1 && count % 2 === 1;
  const seed = index + 1;
  return {
    x: (alone ? 0 : (column - 0.5) * (C.width + C.gapX)) + Math.sin(seed * 91.7) * 0.004,
    y: ((rows - 1) / 2 - row) * (C.height + C.gapY) - 0.015 + Math.sin(seed * 47.3) * 0.003,
    roll: Math.sin(seed * 12.9898) * 0.018,
  };
}

const local = new Matrix4();
const euler = new Euler();
const turn = new Quaternion();
const unit = new Vector3(1, 1, 1);
const scratch = new Vector3();

/** A point and turn on the board face (board space, `z` off the face) in world space. */
export function onBoard(x: number, y: number, z: number, roll: number, position: Vector3, quaternion: Quaternion) {
  local.compose(scratch.set(x, y, z), turn.setFromEuler(euler.set(0, 0, roll)), unit);
  local.premultiply(BOARD_MATRIX).decompose(position, quaternion, scratch);
}

let pinGeometry: LatheGeometry | null = null;

/** The drawing pin's turned head on a short collar, built once and shared by every pin. */
function pinShape() {
  if (!pinGeometry) {
    const profile = [
      [0, 0.0105],
      [0.0045, 0.0102],
      [0.0075, 0.0088],
      [0.0092, 0.0066],
      [0.0095, 0.0048],
      [0.0088, 0.0036],
      [0.0042, 0.0032],
      [0.004, 0.0004],
      [0.0075, 0.0002],
      [0.0075, 0],
      [0, 0],
    ].map(([x, y]) => new Vector2(x, y));
    pinGeometry = new LatheGeometry(profile.reverse(), 32).rotateX(Math.PI / 2);
  }
  return pinGeometry;
}

/** A red drawing pin: a turned head on a short collar, a 2 px hull like every prop. */
export function Pin({ palette }: { palette: Palette }) {
  return <Inked geometry={pinShape()} colour={palette.red} line={palette.line} receive={false} outline="hull" />;
}

/** A straight post from `from` to `to`, tapering. */
function Post({ from, to, top, foot, shift }: { from: Vector3; to: Vector3; top: number; foot: number; shift: number }) {
  const length = from.distanceTo(to);
  const post = useMemo(() => taperedPost(top, foot, length, 0.003), [top, foot, length]);
  const geometry = useMemo(() => grainUV(post, AXIS.y, { shift: [shift, 0.3] }), [post, shift]);
  useEffect(() => () => post.dispose(), [post]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const quaternion = useMemo(
    () => new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), to.clone().sub(from).normalize()),
    [from, to],
  );
  return (
    <group position={from} quaternion={quaternion}>
      <Part geometry={geometry} outline={post} floor={-length} receive={false} />
    </group>
  );
}

const { head, foot, rear, leg } = EASEL;
const POSTS = {
  left: [new Vector3(-head.half, head.y, head.z), new Vector3(-foot.half, 0, foot.z)],
  right: [new Vector3(head.half, head.y, head.z), new Vector3(foot.half, 0, foot.z)],
  rear: [new Vector3(...rear.head), new Vector3(...rear.foot)],
} as const;
const LEDGE_Z = legZ(L.y) + leg.foot / 2 + L.depth / 2 - 0.01;
const { name: N } = EASEL;
/** The name board hangs from the ledge's underside, its back on the front legs' faces where they come furthest forward (at its foot). */
const NAME_Y = L.y - L.height / 2 - N.height / 2;
const NAME_Z = legZ(NAME_Y - N.height / 2) + leg.foot / 2 + N.thickness / 2;

/** The nickel plate on the name board, its face drawn by the scene. */
function NamePlate({ palette, face }: { palette: Palette; face?: CanvasTexture }) {
  const { plate } = N;
  const parts = useMemo(() => ({ plate: roundedBox(plate.width, plate.height, plate.thickness, 1, 0.0005) }), [plate]);
  useDisposeAll(parts);
  return (
    <group position={[0, NAME_Y, NAME_Z + N.thickness / 2 + plate.thickness / 2 + 0.0002]}>
      <Inked geometry={parts.plate} colour={palette.sheetShade} line={palette.line} receive={false} />
      {face && (
        <mesh position={[0, 0, plate.thickness / 2 + 0.0002]}>
          <planeGeometry args={[plate.width - 0.0008, plate.height - 0.0008]} />
          <meshToonMaterial map={face} gradientMap={paperRamp()} />
        </mesh>
      )}
    </group>
  );
}

/**
 * The easel: two raked front legs, a rear prop, the ledge with a lip, the name board under it across the front legs
 * (their cross rail, high enough that from the camera it passes over what stands on the floor behind it) with the
 * player's name on its plate, and the board on the ledge.
 */
export function Easel({ palette, wood, plate }: { palette: Palette; wood: [Material, Material]; plate?: CanvasTexture }) {
  const kit = useMemo(() => ({ wood, palette }), [wood, palette]);
  return (
    <Kit value={kit}>
      <Post from={POSTS.left[0]} to={POSTS.left[1]} top={leg.top} foot={leg.foot} shift={0.1} />
      <Post from={POSTS.right[0]} to={POSTS.right[1]} top={leg.top} foot={leg.foot} shift={0.6} />
      <Post from={POSTS.rear[0]} to={POSTS.rear[1]} top={leg.top} foot={leg.foot} shift={0.35} />
      <Board size={[L.width, L.height, L.depth]} at={[0, L.y, LEDGE_Z]} grain="x" />
      <Board size={[L.width, 0.03, 0.012]} at={[0, L.y + L.height / 2 + 0.012, LEDGE_Z + L.depth / 2 - 0.006]} grain="x" />
      <Board size={[N.width, N.height, N.thickness]} at={[0, NAME_Y, NAME_Z]} grain="x" shift={[0.37, 0.12]} />
      <NamePlate palette={palette} face={plate} />
      <group position={BOARD_AT} quaternion={BOARD_TURN}>
        <Board size={[B.width, B.height, B.thickness]} at={[0, 0, 0]} grain="y" shift={[0.2, 0.1]} />
        <mesh position={[0, 0, B.thickness / 2 + 0.0006]} receiveShadow>
          <planeGeometry args={[B.width - 2 * B.border, B.height - 2 * B.border]} />
          <meshToonMaterial color={palette.sheetShade} gradientMap={paperRamp()} />
        </mesh>
      </group>
    </Kit>
  );
}
