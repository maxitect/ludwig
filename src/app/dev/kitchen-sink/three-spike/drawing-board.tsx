"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { type CanvasTexture, type Group, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { BOARD_TURN, CARD_Z, cardSlot, EASEL, EASEL_SHOT, Easel, onBoard, Pin } from "@/components/three/easel";
import { FrontalCanvas } from "@/components/three/frontal";
import type { Palette } from "@/components/three/palette";
import { paperRamp } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { Choice } from "./desk-study";
import { FIXTURES } from "./preview-fixtures";
import { drawSheet } from "./sheet-art";

const { card: C } = EASEL;
const COUNT = FIXTURES.length;
const slot = (i: number) => cardSlot(i, COUNT);

type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
const newPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 });

function boardPose(i: number, out: Pose) {
  const s = slot(i);
  onBoard(s.x, s.y, CARD_Z, s.roll, out.position, out.quaternion);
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
        const pinAt = new Vector3();
        onBoard(s.x + C.width / 2 - 0.024, s.y + C.height / 2 - 0.022, CARD_Z + 0.001, 0, pinAt, new Quaternion());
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

  const shot = useMemo(() => ({ ...EASEL_SHOT, lens }), [lens]);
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
