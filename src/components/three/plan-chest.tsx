"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import type { CanvasTexture, Group } from "three";
import { CrookedCast, type Jam, JamLabel, useJam } from "./desk-jam";
import { Merged } from "./merged";
import { roundedBox } from "./shapes";
import { Board, escutcheonGeometry, Key, KEYHOLE_ROUND, keyholeGeometry, LIVE, MAX_STEP, PLATE_FACE, RATTLE } from "./desk-model";
import type { Palette } from "./palette";
import { Inked, paperRamp, useDisposeAll } from "./props";
import { useShadowDirty } from "./shadow-gate";

/**
 * The plan chest that stands between the easel's legs, in metres: two banks of three shallow drawers (the desk's two
 * pedestals side by side), a top that overhangs a little, a recessed plinth. Its front is set just behind the front
 * legs' feet. Drawers slide out `open`.
 */
export const CHEST = {
  width: 0.62,
  height: 0.36,
  depth: 0.42,
  front: 0.075,
  top: 0.022,
  /** How far the top overhangs the ends and the front. */
  overhang: 0.006,
  plinth: 0.04,
  end: 0.018,
  stile: 0.018,
  gap: 0.003,
  face: 0.018,
  side: 0.008,
  open: 0.3,
} as const;

const INNER = CHEST.height - CHEST.top - CHEST.plinth;
const FRONT_H = (INNER - 4 * CHEST.gap) / 3;
const BANK = (CHEST.width - 2 * CHEST.end - CHEST.stile) / 2;
const FRONT_W = BANK - 2 * CHEST.gap;
/** A drawer front's width and height. */
export const CHEST_FRONT = { width: FRONT_W, height: FRONT_H } as const;
/** The torn label over a jammed front: where it shows from the front's middle, clear of the label holder, and its size beside the desk's. */
const TORN = { x: -0.092, scale: 0.8 } as const;
const LENGTH = CHEST.depth - CHEST.face - 0.02;

/** Where a drawer's front face is centred: `side` -1 the left bank, `row` 0 the top. */
export function chestDrawerAt(side: 1 | -1, row: number) {
  return [side * (CHEST.stile / 2 + BANK / 2), CHEST.plinth + CHEST.gap + FRONT_H / 2 + (2 - row) * (FRONT_H + CHEST.gap), CHEST.front] as const;
}

/** The case: top, ends, the stile between the banks, the plinth set back, and a dark cavity behind the drawers. Inside a `Kit`. */
export function ChestCarcass({ palette }: { palette: Palette }) {
  const z = CHEST.front - CHEST.depth / 2;
  const sides = CHEST.height - CHEST.top;
  return (
    <>
      <Board size={[CHEST.width + 2 * CHEST.overhang, CHEST.top, CHEST.depth + 0.008]} at={[0, CHEST.height - CHEST.top / 2, z + 0.004]} grain="x" shift={[0.31, 0.6]} />
      {([-1, 1] as const).map((side) => (
        <Board key={side} size={[CHEST.end, sides, CHEST.depth]} at={[side * (CHEST.width / 2 - CHEST.end / 2), sides / 2, z]} grain="y" shift={[side * 0.2, 0.1]} />
      ))}
      <Board size={[CHEST.stile, INNER, CHEST.depth]} at={[0, CHEST.plinth + INNER / 2, z]} grain="y" />
      <Board size={[CHEST.width - 2 * CHEST.end, CHEST.plinth - 0.004, 0.016]} at={[0, (CHEST.plinth - 0.004) / 2, CHEST.front - 0.022]} grain="x" hull={false} />
      <mesh position={[0, CHEST.plinth + INNER / 2, CHEST.front - CHEST.depth + 0.012]}>
        <boxGeometry args={[CHEST.width - 2 * CHEST.end, INNER, 0.004]} />
        <meshBasicMaterial color={palette.line} />
      </mesh>
      <mesh position={[0, CHEST.plinth - 0.002, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CHEST.width - 2 * CHEST.end, CHEST.depth]} />
        <meshBasicMaterial color={palette.line} />
      </mesh>
    </>
  );
}

/** The label holder every plan chest drawer carries: a nickel frame with a card in it, and a lip below it to pull by. On a `crooked` front the lip's shadow is drawn. */
function LabelHolder({ palette, label, crooked = false }: { palette: Palette; label?: CanvasTexture; crooked?: boolean }) {
  const parts = useMemo(
    () => ({
      frame: roundedBox(0.074, 0.032, 0.0016, 1, 0.0006),
      lip: roundedBox(0.074, 0.007, 0.014, 2, 0.002),
    }),
    [],
  );
  useDisposeAll(parts);
  return (
    <group position={[0, 0.012, 0.0008]}>
      <Inked geometry={parts.frame} colour={palette.sheetShade} line={palette.line} receive={false} cast={false} />
      {label && (
        <mesh position={[0, 0.001, 0.0009]}>
          <planeGeometry args={[0.062, 0.022]} />
          <meshToonMaterial map={label} gradientMap={paperRamp()} />
        </mesh>
      )}
      <Inked geometry={parts.lip} colour={palette.sheetShade} line={palette.line} receive={false} cast={!crooked} position={[0, -0.0195, 0.006]} />
      {crooked && (
        <group position={[0, 0, -0.0008]}>
          <CrookedCast palette={palette} width={0.074} top={-0.016} bottom={-0.023} out={0.0138} />
        </group>
      )}
    </group>
  );
}

/** The desk's escutcheon and keyhole, and the desk's key left in the lock once it has opened. */
function Lock({ palette, keyed, x }: { palette: Palette; keyed: boolean; x: number }) {
  const parts = useMemo(() => ({ plate: escutcheonGeometry(), hole: keyholeGeometry() }), []);
  useDisposeAll(parts);
  return (
    <group position={[x, 0.009, 0.0006]}>
      <Inked geometry={parts.plate} colour={palette.sheetShade} line={palette.line} receive={false} cast={false} />
      <mesh geometry={parts.hole} position={[0, 0, 0.0021]}>
        <meshBasicMaterial color={palette.line} />
      </mesh>
      {keyed && (
        <group position={[0, KEYHOLE_ROUND, PLATE_FACE]}>
          <Key palette={palette} />
        </group>
      )}
    </group>
  );
}

/**
 * One drawer, inside a `Kit`: front, label holder, lock (on a top drawer), the box behind, and `children` lying in it.
 * Slides and rattles as the desk's do. The box and its contents are drawn only while the drawer is open or moving:
 * shut, none of it can be seen, and drawn it is most of the chest's triangles and draw calls. They are drawn in the
 * first frame too, before the hero shows the canvas, so their geometry and textures are on the GPU before a drawer
 * first opens and the open does not stall on the upload.
 */
export function ChestDrawer({
  at,
  index,
  open,
  lock,
  jam,
  rattle,
  palette,
  label,
  onPress,
  children,
}: {
  at: readonly [number, number, number];
  index: number;
  open: boolean;
  lock?: "locked" | "keyed";
  /** A jammed drawer sits crooked and gives on each pull, as the desk's does. */
  jam?: Jam;
  rattle: number;
  palette: Palette;
  label?: CanvasTexture;
  onPress: (event: ThreeEvent<MouseEvent>) => void;
  children?: ReactNode;
}) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const target = open ? CHEST.open : 0;
  const shown = useRef(target);
  const box = useRef<Group>(null);
  const moved = useShadowDirty();
  const rattled = useRef({ count: rattle, at: -Infinity });
  const { sit, pull, pose } = useJam(jam, at, FRONT_W);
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
      const moving = sit(node);
      if (box.current) box.current.visible = pose.current.slide > 0;
      if (moving) {
        moved();
        invalidate();
      }
      return;
    }
    const next = shown.current + (target - shown.current) * Math.min(1, Math.min(delta, MAX_STEP) * 9);
    shown.current = Math.abs(target - next) < 0.0005 ? target : next;
    const t = (performance.now() - rattled.current.at) / 1000 / RATTLE.seconds;
    const shake = t >= 0 && t < 1 ? RATTLE.travel * Math.abs(Math.sin(t * Math.PI * RATTLE.shakes)) * (1 - t) : 0;
    node.position.z = at[2] + shown.current + shake;
    /** Drawn only while out: its programs are linked and its art uploaded before the first frame (T291). */
    if (box.current) box.current.visible = shown.current > 0 || target > 0;
    if (shown.current !== target || shake !== 0) {
      moved();
      invalidate();
    }
  });
  const boxH = FRONT_H - 0.014;
  const boxY = -FRONT_H / 2 + 0.004 + boxH / 2;
  const sideX = FRONT_W / 2 - 0.008 - CHEST.side / 2;
  const boxZ = -CHEST.face - LENGTH / 2;
  const drawer = (
    <group ref={group} position={[at[0], at[1], at[2]]} userData={LIVE}>
      <group onClick={onPress}>
        <Board size={[FRONT_W, FRONT_H, CHEST.face]} at={[0, 0, -CHEST.face / 2]} grain="x" shift={[index * 0.17, index * 0.11]} r={0.002} />
        <LabelHolder palette={palette} label={label} crooked={Boolean(jam)} />
        {lock && <Lock palette={palette} keyed={lock === "keyed"} x={Math.sign(at[0]) * 0.098} />}
        {jam && <JamLabel jam={jam} pull={pull} palette={palette} at={[TORN.x, FRONT_H / 2, 0]} face={FRONT_H} scale={TORN.scale} />}
      </group>
      <group ref={box}>
        <Merged>
          <Board size={[CHEST.side, boxH, LENGTH]} at={[-sideX, boxY, boxZ]} grain="z" crease={false} />
          <Board size={[CHEST.side, boxH, LENGTH]} at={[sideX, boxY, boxZ]} grain="z" crease={false} />
          <Board size={[2 * sideX - CHEST.side, boxH, CHEST.side]} at={[0, boxY, -CHEST.face - LENGTH + CHEST.side / 2]} grain="x" crease={false} />
          <Board size={[2 * sideX + CHEST.side, 0.005, LENGTH]} at={[0, boxY - boxH / 2 + 0.0025, boxZ]} grain="x" crease={false} hull={false} />
        </Merged>
        <group position={[0, boxY - boxH / 2 + 0.005, 0]}>{children}</group>
      </group>
    </group>
  );
  if (!jam) return drawer;
  /** A crooked front leaves a gap to see into: the case's mouth behind it is dark, as the desk's is. */
  return (
    <>
      {drawer}
      <mesh position={[at[0], at[1], at[2] - CHEST.face - 0.002]}>
        <planeGeometry args={[FRONT_W + 2 * CHEST.gap, FRONT_H + 2 * CHEST.gap]} />
        <meshBasicMaterial color={palette.line} />
      </mesh>
    </>
  );
}
