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

const SHEET = { width: 2.4, depth: 1.8, thickness: 0.03 } as const;
const PILE = { x: 0.2, z: 0.3 } as const;
/** The measured hand: one sheet at this share of the canvas, tilted this far, in this long. */
export const HAND = {
  heightShare: 0.8,
  widthShare: 0.8,
  tilt: (8 * Math.PI) / 180,
  roll: (1.5 * Math.PI) / 180,
  duration: 200,
  peek: { right: 14, down: 10, depth: 0.08, visible: 3 },
} as const;
const COUNT = FIXTURES.length;

type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
type Hold = { held: boolean; index: number };

const ease = (u: number) => 1 - (1 - u) ** 3;
const quarter = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0));

function deskPose(i: number, out: Pose) {
  const yaw = Math.sin((i + 1) * 12.9898) * 0.09;
  out.position.set(PILE.x, (COUNT - 1 - i + 0.5) * SHEET.thickness, PILE.z);
  out.quaternion.setFromEuler(new Euler(0, yaw, 0));
  out.scale = 1;
}

/** Where sheet `i` goes when held: the front sheet faces the camera, the rest are stacked behind it or set aside to its left. */
function heldPose(i: number, index: number, camera: Camera, size: { width: number; height: number }, zoom: number, out: Pose) {
  const px =
    Math.min(HAND.widthShare * size.width, HAND.heightShare * size.height * (SHEET.width / SHEET.depth));
  const unit = 1 / zoom;
  const right = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  out.position.copy(camera.position).addScaledVector(forward, 12);
  out.scale = px / (SHEET.width * zoom);
  const tilt = new Quaternion().setFromEuler(new Euler(-HAND.tilt, 0, HAND.roll + (i - index) * 0.01));
  out.quaternion.copy(camera.quaternion).multiply(tilt).multiply(quarter);
  if (i > index) {
    const j = Math.min(i - index, HAND.peek.visible);
    out.position
      .addScaledVector(right, HAND.peek.right * j * unit)
      .addScaledVector(up, -HAND.peek.down * j * unit)
      .addScaledVector(forward, HAND.peek.depth * j);
    out.quaternion.copy(camera.quaternion).multiply(new Quaternion().setFromEuler(new Euler(-HAND.tilt, 0, HAND.roll))).multiply(quarter);
  } else if (i < index) {
    const k = Math.min(index - i, HAND.peek.visible);
    out.position
      .addScaledVector(right, -(px + 8) * unit)
      .addScaledVector(up, -HAND.peek.down * k * unit)
      .addScaledVector(forward, HAND.peek.depth * k);
    out.quaternion.copy(camera.quaternion).multiply(new Quaternion().setFromEuler(new Euler(-HAND.tilt, 0, HAND.roll + 0.1 * k))).multiply(quarter);
  }
}

type Anim = { from: Pose; at: number; key: string };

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
      else deskPose(i, scratch);
      let anim = anims.current[i];
      if (!anim) {
        anim = anims.current[i] = { from: { position: scratch.position.clone(), quaternion: scratch.quaternion.clone(), scale: scratch.scale }, at: -1e9, key };
      }
      if (anim.key !== key) {
        anim.from = { position: cur.position.clone(), quaternion: cur.quaternion.clone(), scale: cur.scale };
        anim.at = now;
        anim.key = key;
      }
      const u = duration === 0 ? 1 : Math.min(1, (now - anim.at) / duration);
      const e = ease(u);
      cur.position.lerpVectors(anim.from.position, scratch.position, e);
      cur.quaternion.slerpQuaternions(anim.from.quaternion, scratch.quaternion, e);
      cur.scale = anim.from.scale + (scratch.scale - anim.from.scale) * e;
      group.position.copy(cur.position);
      group.quaternion.copy(cur.quaternion);
      group.scale.setScalar(cur.scale);
      const shadow = shadows.current[i];
      if (shadow) shadow.scale.setScalar(hold.held && i === hold.index ? 1 : 0.0001);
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
            scale={0.0001}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.05, -0.02, 0.05]}>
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

  const pickUp = useCallback((index = 0) => setHold({ held: true, index }), []);
  const putDown = useCallback(() => {
    setHold((state) => ({ ...state, held: false }));
  }, []);
  const flip = useCallback((step: 1 | -1) => setHold((state) => ({ ...state, index: Math.min(COUNT - 1, Math.max(0, state.index + step)) })), []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") putDown();
    else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      if (hold.held) flip(1);
      else pickUp(0);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      if (hold.held) flip(-1);
    } else if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
      event.preventDefault();
      if (hold.held) putDown();
      else pickUp(0);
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
            <Pencil palette={palette} position={[-2.6, 0.07, 1.4]} rotation={[0, 0.5, 0]} />
            <Pile
              palette={palette}
              textures={textures}
              hold={hold}
              duration={reduce ? 0 : HAND.duration}
              onPress={() => pickUp(0)}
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
        <button className="border-2 border-border px-2" onClick={() => pickUp(0)}>Pick up</button>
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
