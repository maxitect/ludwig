"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  type CanvasTexture,
  Euler,
  type Group,
  LatheGeometry,
  type Material,
  Matrix4,
  type PerspectiveCamera,
  Quaternion,
  Vector2,
  Vector3,
} from "three";
import type { Palette } from "@/components/three/palette";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { Board, Kit, Part, taperedPost } from "@/components/three/desk-model";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { Choice } from "./desk-study";
import { FrontalCanvas, type Shot } from "@/components/three/frontal";
import { FIXTURES } from "./preview-fixtures";
import { Inked, paperRamp } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { drawSheet } from "./sheet-art";
import { AXIS, grainUV } from "@/components/three/wood";

/** The easel and its board, in metres. The board leans back on a ledge between two raked front legs; a third leg props it. */
export const EASEL = {
  head: { y: 1.86, z: -0.1, half: 0.085 },
  foot: { z: 0.14, half: 0.4 },
  rear: { head: [0, 1.8, -0.14], foot: [0, 0, -0.62] },
  leg: { top: 0.032, foot: 0.036 },
  ledge: { y: 0.6, width: 0.98, depth: 0.075, height: 0.028 },
  board: { width: 0.86, height: 1.06, thickness: 0.022, border: 0.03 },
  card: { width: 0.36, height: 0.27, gapX: 0.045, gapY: 0.05, stand: 0.003 },
} as const;

const { board: B, card: C, ledge: L } = EASEL;
const COUNT = FIXTURES.length;
/** The board leans back this far: the front legs' rake. */
const LEAN = Math.atan2(EASEL.foot.z - EASEL.head.z, EASEL.head.y);
const legZ = (y: number) => EASEL.foot.z + (EASEL.head.z - EASEL.foot.z) * (y / EASEL.head.y);
/** The board's centre and turn: its bottom edge stands on the ledge, its back against the front legs. */
const BOARD_AT = new Vector3(
  0,
  L.y + L.height / 2 + (B.height / 2) * Math.cos(LEAN),
  legZ(L.y + (B.height / 2) * Math.cos(LEAN)) + EASEL.leg.foot / 2 + B.thickness / 2 + 0.004,
);
const BOARD_TURN = new Quaternion().setFromEuler(new Euler(-LEAN, 0, 0));
const BOARD_MATRIX = new Matrix4().compose(BOARD_AT, BOARD_TURN, new Vector3(1, 1, 1));

/** Where card `i` is pinned on the board face: two columns, three rows, each a hair off square. */
function slot(i: number) {
  const column = i % 2;
  const row = Math.floor(i / 2);
  const seed = i + 1;
  return {
    x: (column - 0.5) * (C.width + C.gapX) + Math.sin(seed * 91.7) * 0.004,
    y: (1 - row) * (C.height + C.gapY) - 0.015 + Math.sin(seed * 47.3) * 0.003,
    roll: Math.sin(seed * 12.9898) * 0.018,
  };
}

type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
const newPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 });
const local = new Matrix4();
const euler = new Euler();
const scratchScale = new Vector3();

function boardPose(i: number, out: Pose) {
  const s = slot(i);
  local.compose(
    new Vector3(s.x, s.y, B.thickness / 2 + C.stand),
    new Quaternion().setFromEuler(euler.set(0, 0, s.roll)),
    new Vector3(1, 1, 1),
  );
  local.premultiply(BOARD_MATRIX).decompose(out.position, out.quaternion, scratchScale);
  out.scale = 1;
}

const forward = new Vector3();
const up = new Vector3();
const HAND = { distance: 0.7, share: 0.9, lift: 0.07, duration: 260, cast: 4 } as const;

/** The held card: square to the camera, `HAND.share` of the canvas wide, a little above centre to clear the controls. */
function heldPose(camera: PerspectiveCamera, aspect: number, out: Pose) {
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const height = 2 * HAND.distance * tan;
  const width = height * aspect;
  forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  out.position.copy(camera.position).addScaledVector(forward, HAND.distance).addScaledVector(up, height * HAND.lift);
  out.quaternion.copy(camera.quaternion);
  out.scale = Math.min((HAND.share * width) / C.width, (0.6 * height) / C.height);
}

const ease = (u: number) => 1 - (1 - u) ** 3;

/** A red drawing pin: a turned head on a short collar, a 2 px hull like every prop. */
function Pin({ palette }: { palette: Palette }) {
  const geometry = useMemo(() => {
    const profile = [
      new Vector2(0, 0.0105),
      new Vector2(0.0045, 0.0102),
      new Vector2(0.0075, 0.0088),
      new Vector2(0.0092, 0.0066),
      new Vector2(0.0095, 0.0048),
      new Vector2(0.0088, 0.0036),
      new Vector2(0.0042, 0.0032),
      new Vector2(0.004, 0.0004),
      new Vector2(0.0075, 0.0002),
      new Vector2(0.0075, 0),
      new Vector2(0, 0),
    ];
    return new LatheGeometry(profile.reverse(), 32).rotateX(Math.PI / 2);
  }, []);
  return <Inked geometry={geometry} colour={palette.red} line={palette.line} receive={false} outline="hull" />;
}

/** One card: paper with its preview and an ink border. */
function Card({ palette, texture }: { palette: Palette; texture?: CanvasTexture }) {
  return (
    <>
      <Block size={[C.width, C.height, 0.0012]} colour={palette.sheet} line={palette.line} receive />
      {texture && (
        <mesh position={[0, 0, 0.0007]} receiveShadow>
          <planeGeometry args={[C.width, C.height]} />
          <meshToonMaterial map={texture} gradientMap={paperRamp()} />
        </mesh>
      )}
    </>
  );
}

type Anim = { from: Pose; at: number; key: string };

/** The six cards: pinned on the board, or one held up to the camera. Frames are drawn only while a card moves. */
function Cards({
  palette,
  textures,
  held,
  duration,
  onPick,
}: {
  palette: Palette;
  textures: CanvasTexture[];
  held: number | null;
  duration: number;
  onPick: (i: number) => void;
}) {
  const groups = useRef<(Group | null)[]>([]);
  const pins = useRef<(Group | null)[]>([]);
  const casts = useRef<(Group | null)[]>([]);
  const anims = useRef<(Anim | undefined)[]>([]);
  const current = useRef<Pose[]>(Array.from({ length: COUNT }, newPose));
  const target = useMemo(() => newPose(), []);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => invalidate(), [held, invalidate]);

  useFrame((state) => {
    const now = performance.now();
    let moving = false;
    for (let i = 0; i < COUNT; i++) {
      const group = groups.current[i];
      if (!group) continue;
      const lifted = held === i;
      if (lifted) heldPose(state.camera as PerspectiveCamera, state.size.width / state.size.height, target);
      else boardPose(i, target);
      const key = lifted ? "held" : "board";
      const cur = current.current[i];
      let anim = anims.current[i];
      if (!anim) {
        cur.position.copy(target.position);
        cur.quaternion.copy(target.quaternion);
        cur.scale = target.scale;
        anim = anims.current[i] = { from: { ...newPose(), scale: 1 }, at: -1e9, key };
      }
      if (anim.key !== key) {
        anim.from = { position: cur.position.clone(), quaternion: cur.quaternion.clone(), scale: cur.scale };
        anim.at = now + (lifted ? 60 : 0);
        anim.key = key;
      }
      const u = duration === 0 ? 1 : Math.min(1, Math.max(0, (now - anim.at) / duration));
      const e = ease(u);
      cur.position.lerpVectors(anim.from.position, target.position, e);
      cur.quaternion.slerpQuaternions(anim.from.quaternion, target.quaternion, e);
      cur.scale = anim.from.scale + (target.scale - anim.from.scale) * e;
      group.position.copy(cur.position);
      group.quaternion.copy(cur.quaternion);
      group.scale.setScalar(cur.scale);
      const cast = casts.current[i];
      if (cast) {
        const camera = state.camera as PerspectiveCamera;
        const perMetre = state.size.height / (2 * HAND.distance * Math.tan((camera.fov * Math.PI) / 360));
        const offset = HAND.cast / (perMetre * cur.scale);
        cast.position.set(offset, -offset, -0.0012);
        cast.visible = lifted && u === 1;
      }
      const pin = pins.current[i];
      if (pin) pin.visible = !lifted || u < 0.05;
      group.traverse((node) => {
        node.castShadow = !lifted && u === 1;
      });
      if (u < 1) moving = true;
    }
    if (moving) state.invalidate();
  });

  return (
    <>
      {FIXTURES.map(({ key }, i) => {
        const s = slot(i);
        const pinAt = new Vector3(s.x + C.width / 2 - 0.024, s.y + C.height / 2 - 0.022, B.thickness / 2 + C.stand + 0.001).applyMatrix4(BOARD_MATRIX);
        return (
          <group key={key}>
            <group
              ref={(node) => {
                groups.current[i] = node;
              }}
              onClick={(event: ThreeEvent<MouseEvent>) => {
                event.stopPropagation();
                if (event.delta > 6) return;
                onPick(i);
              }}
            >
              <group
                ref={(node) => {
                  casts.current[i] = node;
                }}
                visible={false}
              >
                <mesh>
                  <planeGeometry args={[C.width, C.height]} />
                  <meshBasicMaterial color={palette.cast} transparent opacity={palette.castOpacity} />
                </mesh>
              </group>
              <Card palette={palette} texture={textures[i]} />
            </group>
            <group
              ref={(node) => {
                pins.current[i] = node;
              }}
              position={pinAt}
              quaternion={BOARD_TURN}
            >
              <Pin palette={palette} />
            </group>
          </group>
        );
      })}
    </>
  );
}

/** A straight post from `from` to `to`, tapering. */
function Post({ from, to, top, foot, shift }: { from: Vector3; to: Vector3; top: number; foot: number; shift: number }) {
  const length = from.distanceTo(to);
  const geometry = useMemo(
    () => grainUV(taperedPost(top, foot, length, 0.003), AXIS.y, { shift: [shift, 0.3] }),
    [top, foot, length, shift],
  );
  const quaternion = useMemo(
    () => new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), to.clone().sub(from).normalize()),
    [from, to],
  );
  return (
    <group position={from} quaternion={quaternion}>
      <Part geometry={geometry} floor={-length} receive={false} />
    </group>
  );
}

/** The easel: two raked front legs, a rear prop, a cross rail, the ledge with a lip, and the board on it. */
function Easel({ palette, wood }: { palette: Palette; wood: [Material, Material] }) {
  const kit = useMemo(() => ({ wood, palette }), [wood, palette]);
  const { head, foot, rear, leg } = EASEL;
  const posts = useMemo(
    () => ({
      left: [new Vector3(-head.half, head.y, head.z), new Vector3(-foot.half, 0, foot.z)] as const,
      right: [new Vector3(head.half, head.y, head.z), new Vector3(foot.half, 0, foot.z)] as const,
      rear: [new Vector3(...rear.head), new Vector3(...rear.foot)] as const,
    }),
    [head, foot, rear],
  );
  const halfAt = (y: number) => foot.half + (head.half - foot.half) * (y / head.y);
  const railY = 0.3;
  const ledgeZ = legZ(L.y) + leg.foot / 2 + L.depth / 2 - 0.01;
  return (
    <Kit value={kit}>
      <Post from={posts.left[0]} to={posts.left[1]} top={leg.top} foot={leg.foot} shift={0.1} />
      <Post from={posts.right[0]} to={posts.right[1]} top={leg.top} foot={leg.foot} shift={0.6} />
      <Post from={posts.rear[0]} to={posts.rear[1]} top={leg.top} foot={leg.foot} shift={0.35} />
      <Board size={[2 * halfAt(railY) + 0.02, 0.03, 0.02]} at={[0, railY, legZ(railY) - 0.03]} grain="x" />
      <Board size={[L.width, L.height, L.depth]} at={[0, L.y, ledgeZ]} grain="x" />
      <Board size={[L.width, 0.03, 0.012]} at={[0, L.y + L.height / 2 + 0.012, ledgeZ + L.depth / 2 - 0.006]} grain="x" />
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

function Scene({ palette, textures, held, duration, onPick }: { palette: Palette; textures: CanvasTexture[]; held: number | null; duration: number; onPick: (i: number) => void }) {
  const ink = palette.room.getHSL({ h: 0, s: 0, l: 0 }).l < 0.5;
  const wood = useWood(ink ? "birch" : "walnut", "toon");
  return (
    <>
      <KeyLight soft={false} />
      <Room palette={palette} wall={-0.75} />
      {wood && <Easel palette={palette} wood={wood} />}
      <Cards palette={palette} textures={textures} held={held} duration={duration} onPick={onPick} />
    </>
  );
}

const SHOT: Shot = { pitch: 6, lens: 40, box: { min: [-0.46, 0, -0.1], max: [0.46, 1.9, 0.2] }, margin: 0.92 };

/**
 * The phone desk: a drawing board on an easel with the puzzles pinned to it as cards. Tap a card to take it off the
 * board; Next and Previous (or a sideways swipe, or the arrow keys) put it back and take the next; Put back returns it.
 */
export function DrawingBoard() {
  const palette = usePalette();
  const reduce = useReduceMotion();
  const [textures, setTextures] = useState<CanvasTexture[]>([]);
  const [held, setHeld] = useState<number | null>(null);
  const [stage, setStage] = useState(false);
  const [lens, setLens] = useState<number>(40);
  const swipe = useRef<number | null>(null);

  useEffect(() => {
    if (!palette) return;
    let live = true;
    (async () => {
      const made: CanvasTexture[] = [];
      for (const fixture of FIXTURES) made.push(textureOf((await drawSheet(fixture, palette, 4)).canvas));
      if (live) setTextures(made);
    })();
    return () => {
      live = false;
    };
  }, [palette]);
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);

  const shot = useMemo(() => ({ ...SHOT, lens }), [lens]);
  const browse = (step: 1 | -1) => setHeld((i) => (i === null ? 0 : Math.min(COUNT - 1, Math.max(0, i + step))));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") setHeld(null);
    else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      browse(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      if (held !== null) browse(-1);
    } else if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
      event.preventDefault();
      setHeld((i) => (i === null ? 0 : null));
    }
  };
  const onPointerDown = (event: PointerEvent) => {
    swipe.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (swipe.current === null || held === null) return;
    const dx = event.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 40) browse(dx < 0 ? 1 : -1);
  };
  const button = "min-h-11 min-w-11 border-2 border-border bg-card px-3 font-display text-sm font-bold uppercase";

  return (
    <div className="flex flex-col gap-2" data-dev="drawing-board">
      <div data-controls className={stage ? "fixed left-2 top-2 z-[62] flex flex-wrap gap-2 bg-card p-1" : "flex flex-wrap gap-2"}>
        <Choice label="lens" options={[50, 40, 35] as const} value={lens as 50 | 40 | 35} onChange={setLens} />
        <button type="button" className="border-2 border-border px-1.5 py-0.5 text-xs" onClick={() => setStage((s) => !s)}>
          {stage ? "Exit stage" : "Stage"}
        </button>
      </div>
      <div
        role="group"
        tabIndex={0}
        aria-label="The drawing board. Press Enter to take the first card, arrow keys to browse, Escape to put it back."
        data-held={held ?? "none"}
        className={stage ? "fixed inset-0 z-[60] bg-card" : "relative h-[720px] w-full max-w-[420px] overflow-hidden border-2 border-border"}
        style={{ touchAction: "pan-y" }}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {palette && (
          <FrontalCanvas shot={shot} label="A drawing board on an easel with puzzle cards pinned to it" onPointerMissed={() => setHeld(null)}>
            <Scene palette={palette} textures={textures} held={held} duration={reduce ? 0 : HAND.duration} onPick={(i) => setHeld((h) => (h === i ? null : i))} />
          </FrontalCanvas>
        )}
        {held !== null && (
          <div className="absolute inset-x-0 bottom-4 z-[61] flex justify-center gap-2" data-board-controls>
            <button type="button" className={button} onClick={() => browse(-1)} disabled={held === 0}>
              Previous
            </button>
            <button type="button" className={button} onClick={() => setHeld(null)}>
              Put back
            </button>
            <button type="button" className={button} onClick={() => browse(1)} disabled={held === COUNT - 1}>
              Next
            </button>
          </div>
        )}
      </div>
      <p role="status" className="sr-only">
        {held === null ? "Cards on the board" : `Holding ${FIXTURES[held].title}, card ${held + 1} of ${COUNT}`}
      </p>
    </div>
  );
}
