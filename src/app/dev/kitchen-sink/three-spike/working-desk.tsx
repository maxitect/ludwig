"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { type CanvasTexture, type Camera, Euler, type Group, Quaternion, Vector3 } from "three";
import { Block } from "@/components/three/solid";
import type { Palette } from "@/components/three/palette";
import { usePalette } from "@/components/three/use-palette";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { paperRamp } from "./preview-compare";
import { FIXTURES } from "./preview-fixtures";
import { Pencil } from "./props";
import { DeskBase, SpikeCanvas } from "./scene-kit";
import { drawSheet } from "./sheet-art";
import { textureOf } from "./rasterise";

const SHEET = { width: 2.4, depth: 1.8, thickness: 0.016 } as const;
const PILE = { x: 0.2, z: 0.3 } as const;
/** The measured hand: one sheet at this share of the canvas, tilted this far, in this long. */
export const HAND = {
  heightShare: 0.8,
  widthShare: 0.8,
  tilt: (8 * Math.PI) / 180,
  roll: (1.5 * Math.PI) / 180,
  duration: 200,
  /** The front sheet leads on the way up and lands last on the way down, each sheet this much apart, so the pile trails like paper and never passes through itself. */
  stagger: 16,
  peek: { right: 14, down: 10, depth: 0.08, visible: 3, fan: (0.9 * Math.PI) / 180 },
  /** The hard offset shadow each held sheet throws on the one behind, in pixels: `paper-sheet`'s `3px 3px 0`. */
  cast: 3,
} as const;
const COUNT = FIXTURES.length;

type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
type Hold = { held: boolean; index: number };

const ease = (u: number) => 1 - (1 - u) ** 3;
const quarter = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0));

/** Where sheet `i` lies on the desk: the sheet last at the front is on top, the ones leafed past it at the bottom. */
function deskPose(i: number, index: number, out: Pose) {
  const seed = i + 1;
  const rank = (i - index + COUNT) % COUNT;
  out.position.set(
    PILE.x + Math.sin(seed * 78.233) * 0.04,
    (COUNT - 1 - rank + 0.5) * SHEET.thickness,
    PILE.z + Math.sin(seed * 37.719) * 0.03,
  );
  out.quaternion.setFromEuler(euler.set(0, Math.sin(seed * 12.9898) * 0.09, 0));
  out.scale = 1;
}

const right = new Vector3();
const up = new Vector3();
const forward = new Vector3();
const euler = new Euler();
const turn = new Quaternion();

/** The held front sheet's width in pixels: `HAND`'s share of the canvas. */
const heldWidth = (size: { width: number; height: number }) =>
  Math.min(HAND.widthShare * size.width, HAND.heightShare * size.height * (SHEET.width / SHEET.depth));

/** Where sheet `i` goes when held: the front sheet faces the camera, the rest fan out behind it or are set aside to its left. The fan as a whole is centred. */
function heldPose(i: number, index: number, camera: Camera, size: { width: number; height: number }, zoom: number, out: Pose) {
  const px = heldWidth(size);
  const unit = 1 / zoom;
  const { peek } = HAND;
  right.set(1, 0, 0).applyQuaternion(camera.quaternion);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const fanned = Math.min(COUNT - 1 - index, peek.visible);
  const steps = Math.min(Math.abs(i - index), peek.visible);
  const across = i < index ? -(px + 8) : peek.right * steps;
  out.position
    .copy(camera.position)
    .addScaledVector(forward, 12 + peek.depth * steps)
    .addScaledVector(right, (across - (peek.right * fanned) / 2) * unit)
    .addScaledVector(up, (-peek.down * steps + (peek.down * fanned) / 2) * unit);
  out.scale = px / (SHEET.width * zoom);
  const roll = HAND.roll + (i < index ? 0.1 * steps : -peek.fan * steps);
  out.quaternion.copy(camera.quaternion).multiply(turn.setFromEuler(euler.set(-HAND.tilt, 0, roll))).multiply(quarter);
}

type Anim = { from: Pose; at: number; key: string; held: boolean; leafing: boolean };

/** The pile: six sheets that tween (about 200 ms, ease-out) between lying on the desk and being held, rendering on demand. */
function Pile({
  palette,
  textures,
  hold,
  duration,
  onPress,
  onFlip,
  onFrame,
}: {
  palette: Palette;
  textures: CanvasTexture[];
  hold: Hold;
  duration: number;
  onPress: () => void;
  onFlip: (step: 1 | -1) => void;
  onFrame?: (ms: number) => void;
}) {
  const groups = useRef<(Group | null)[]>([]);
  const shadows = useRef<(Group | null)[]>([]);
  const anims = useRef<Anim[]>([]);
  const casting = useRef<boolean[]>([]);
  const invalidate = useThree((state) => state.invalidate);
  const scratch = useMemo<Pose>(() => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 }), []);
  const current = useRef<Pose[]>(
    Array.from({ length: COUNT }, () => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 })),
  );

  useEffect(() => {
    invalidate();
  }, [hold.held, hold.index, invalidate]);

  useFrame((state) => {
    const started = performance.now();
    const now = started;
    const zoom = state.camera.zoom;
    const key = `${hold.held}-${hold.index}`;
    let moving = false;
    for (let i = 0; i < COUNT; i++) {
      const group = groups.current[i];
      if (!group) continue;
      const cur = current.current[i];
      if (hold.held) heldPose(i, hold.index, state.camera, state.size, zoom, scratch);
      else deskPose(i, hold.index, scratch);
      let anim = anims.current[i];
      if (!anim) {
        anim = anims.current[i] = { from: { position: scratch.position.clone(), quaternion: scratch.quaternion.clone(), scale: scratch.scale }, at: -1e9, key, held: hold.held, leafing: false };
      }
      if (anim.key !== key) {
        anim.from = { position: cur.position.clone(), quaternion: cur.quaternion.clone(), scale: cur.scale };
        const steps = Math.min(Math.abs(i - hold.index), HAND.peek.visible);
        const order = hold.held ? steps : HAND.peek.visible - steps;
        anim.leafing = anim.held === hold.held;
        anim.at = now + (anim.leafing || duration === 0 ? 0 : HAND.stagger * order);
        anim.key = key;
        anim.held = hold.held;
      }
      const u = duration === 0 ? 1 : Math.min(1, Math.max(0, (now - anim.at) / duration));
      const e = ease(u);
      cur.position.lerpVectors(anim.from.position, scratch.position, e);
      cur.quaternion.slerpQuaternions(anim.from.quaternion, scratch.quaternion, e);
      cur.scale = anim.from.scale + (scratch.scale - anim.from.scale) * e;
      group.position.copy(cur.position);
      group.quaternion.copy(cur.quaternion);
      group.scale.setScalar(cur.scale);
      const shadow = shadows.current[i];
      if (shadow) {
        const offset = HAND.cast / (zoom * cur.scale);
        shadow.position.set(offset, -SHEET.thickness, offset);
        shadow.visible = hold.held && (u === 1 || anim.leafing);
      }
      const resting = !hold.held && u === 1;
      if (casting.current[i] !== resting) {
        casting.current[i] = resting;
        group.traverse((node) => {
          node.castShadow = resting;
        });
      }
      if (u < 1) moving = true;
    }
    if (moving) state.invalidate();
    onFrame?.(performance.now() - started);
  });

  return (
    <>
      {FIXTURES.map(({ key }, i) => (
        <group
          key={key}
          ref={(node) => {
            groups.current[i] = node;
          }}
          onClick={(event: ThreeEvent<MouseEvent>) => {
            event.stopPropagation();
            if (event.delta > 6) return;
            if (!hold.held) onPress();
            else if (i === hold.index) onFlip(event.eventObject.worldToLocal(event.point.clone()).x > 0 ? 1 : -1);
            else onFlip(i > hold.index ? 1 : -1);
          }}
        >
          <group
            ref={(node) => {
              shadows.current[i] = node;
            }}
            visible={false}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[SHEET.width, SHEET.depth]} />
              <meshBasicMaterial color={palette.cast} transparent opacity={palette.castOpacity} />
            </mesh>
          </group>
          <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} receive />
          {textures[i] && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness / 2 + 0.001, 0]} receiveShadow>
              <planeGeometry args={[SHEET.width, SHEET.depth]} />
              <meshToonMaterial map={textures[i]} gradientMap={paperRamp()} />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
}

export function WorkingDesk() {
  const palette = usePalette();
  const reduce = useReduceMotion();
  const [textures, setTextures] = useState<CanvasTexture[]>([]);
  const [hold, setHold] = useState<Hold>({ held: false, index: 0 });
  const swipe = useRef<number | null>(null);
  const frames = useRef<number[]>([]);
  const [report, setReport] = useState("");
  const links = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!palette || textures.length) return;
    let live = true;
    (async () => {
      const made: CanvasTexture[] = [];
      for (const fixture of FIXTURES) made.push(textureOf((await drawSheet(fixture, palette, 4)).canvas));
      if (live) setTextures(made);
    })();
    return () => {
      live = false;
    };
  }, [palette, textures.length]);

  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);

  const pickUp = useCallback((index?: number) => setHold((state) => ({ held: true, index: index ?? state.index })), []);
  const putDown = useCallback(() => {
    setHold((state) => ({ ...state, held: false }));
  }, []);
  const flip = useCallback((step: 1 | -1) => setHold((state) => ({ ...state, index: Math.min(COUNT - 1, Math.max(0, state.index + step)) })), []);

  /** In the link list the focused link is the front sheet, so an arrow key moves focus and focus does the sifting. */
  const step = (by: 1 | -1) => {
    const items = Array.from(links.current?.querySelectorAll("a") ?? []);
    const at = items.findIndex((item) => item === document.activeElement);
    if (at < 0) flip(by);
    else items[at + by]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") putDown();
    else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      if (hold.held) step(1);
      else pickUp();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      if (hold.held) step(-1);
    } else if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
      event.preventDefault();
      if (hold.held) putDown();
      else pickUp();
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    swipe.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (swipe.current === null || !hold.held) return;
    const dx = event.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 40) flip(dx < 0 ? 1 : -1);
  };

  const current = FIXTURES[hold.index];
  return (
    <div className="flex flex-col gap-2" data-dev="working-desk">
      <div
        role="group"
        tabIndex={0}
        aria-label="The desk. Press Enter to pick up the pile, arrow keys to leaf through it, Escape to put it down."
        className="relative h-[460px] w-full overflow-hidden border-2 border-border md:h-[640px]"
        data-held={hold.held}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        style={{ touchAction: "pan-y", maxWidth: "calc(100vw - 2rem)" }}
      >
        {palette && (
          <SpikeCanvas frame={{ width: 10, height: 5.8 }} aria-hidden="true" onPointerMissed={putDown}>
            <DeskBase palette={palette} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} onClick={putDown}>
              <planeGeometry args={[40, 40]} />
              <meshBasicMaterial visible={false} />
            </mesh>
            <Pencil palette={palette} position={[-2.6, 0, 1.4]} rotation={[0, 0.5, 0]} />
            <Pile
              palette={palette}
              textures={textures}
              hold={hold}
              duration={reduce ? 0 : HAND.duration}
              onPress={pickUp}
              onFlip={flip}
              onFrame={(ms) => frames.current.push(ms)}
            />
          </SpikeCanvas>
        )}
      </div>
      <p role="status" className="sr-only">
        {hold.held ? `Holding ${current.title}, sheet ${hold.index + 1} of ${COUNT}` : "Pile on the desk"}
      </p>
      <nav aria-label="Sheets in the pile">
        <ul
          ref={links}
          onKeyDown={onKeyDown}
          className="flex flex-wrap gap-2"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) putDown();
          }}
        >
          {FIXTURES.map(({ key, title }, i) => (
            <li key={key}>
              <a
                href={`#${key}`}
                className="border-2 border-border px-2 py-1 font-display text-sm font-bold uppercase focus-visible:bg-primary focus-visible:text-primary-foreground"
                aria-current={hold.held && hold.index === i ? "true" : undefined}
                onFocus={() => pickUp(i)}
                onClick={(event) => event.preventDefault()}
              >
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-wrap gap-2 text-sm">
        <button className="border-2 border-border px-2" onClick={() => pickUp()}>Pick up</button>
        <button className="border-2 border-border px-2" onClick={() => flip(-1)}>Previous</button>
        <button className="border-2 border-border px-2" onClick={() => flip(1)}>Next</button>
        <button className="border-2 border-border px-2" onClick={putDown}>Put down</button>
        <button
          className="border-2 border-border px-2"
          onClick={() => {
            const sample = frames.current.slice(-60);
            const sorted = [...sample].sort((a, b) => a - b);
            setReport(`useFrame body: median ${sorted[Math.floor(sorted.length / 2)]?.toFixed(2)} ms, p95 ${sorted[Math.floor(sorted.length * 0.95)]?.toFixed(2)} ms over ${sample.length} frames; frames drawn so far ${frames.current.length}`);
          }}
        >
          Frame report
        </button>
      </div>
      <pre data-stat className="whitespace-pre-wrap text-xs">{report}</pre>
    </div>
  );
}
