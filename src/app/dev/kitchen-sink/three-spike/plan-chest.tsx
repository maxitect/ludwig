"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { type ReactNode, type RefObject, useEffect, useMemo, useRef } from "react";
import { type CanvasTexture, type Group, type Material, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CalendarPad, CaseFolder, FOLDER, FoundNote, NOTE, TRAIL_FILE, TrailFile } from "@/components/desk/desk-scene/desk-props";
import { caseKey, findKey } from "@/components/desk/desk-scene/drawer-list";
import { type DeskPlace, DRAWER_OF, type Drawer, type Drawers, SHEET } from "@/components/desk/desk-scene/model";
import { Board, escutcheonGeometry, Key, KEYHOLE_ROUND, keyholeGeometry, Kit, MAX_STEP, PLATE_FACE, RATTLE } from "@/components/three/desk-model";
import type { Shot } from "@/components/three/frontal";
import type { Palette } from "@/components/three/palette";
import { Inked, paperRamp, useDisposeAll } from "@/components/three/props";
import { Block } from "@/components/three/solid";

/**
 * A low plan chest stood between the easel's legs, in metres: two banks of three shallow drawers (the desk's two
 * pedestals), a top that overhangs a little, a recessed plinth. Its front is set just behind the front legs' feet.
 */
export const CHEST = {
  width: 0.62,
  height: 0.36,
  depth: 0.42,
  front: 0.075,
  top: 0.022,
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
const LENGTH = CHEST.depth - CHEST.face - 0.02;
/** Things in a drawer are drawn at this share of the desk's: an index card and a smaller file, to fit the narrower drawer. */
export const ITEM = 0.72;

/** Where a drawer's front face is centred: `side` -1 the left bank, `row` 0 the top. */
export function chestDrawerAt(side: 1 | -1, row: number) {
  return [side * (CHEST.stile / 2 + BANK / 2), CHEST.plinth + CHEST.gap + FRONT_H / 2 + (2 - row) * (FRONT_H + CHEST.gap), CHEST.front] as const;
}

/** The pad stands at the top's front right; pressed, it slides 130 mm in towards the middle and shows the note. */
export const PAD_AT = [0.225, CHEST.height, CHEST.front - 0.07] as const;
const PAD_SLIDE = 0.13;
const NOTE_AT = [0.228, CHEST.height, CHEST.front - 0.078] as const;

/**
 * The Snowed-In Case's file stands on the chest top, leaning back as T239 leans it on the floor, set 100 mm in from
 * the back so its top edge shows a clear gap under the name board rather than touching it.
 */
const FILE_LEAN = (32 * Math.PI) / 180;
const FILE_AT = [0, CHEST.height, CHEST.front - CHEST.depth + 0.1 + TRAIL_FILE.depth * Math.sin(FILE_LEAN)] as const;

const shotBox = { x: CHEST.width / 2 + 0.03 };

/**
 * The camera's three looks at the chest. Each frames the chest's width and runs up to `above` (the ledge), so on a
 * portrait screen the chest sits in the lower half under the name board, rather than floating over an empty floor.
 */
export function chestShots(above: number) {
  return {
    /** Lowered to the chest: its fronts fill the width. */
    drawers: { pitch: 8, lens: 50, box: { min: [-shotBox.x, 0, CHEST.front - 0.02], max: [shotBox.x, above, CHEST.front + 0.03] }, margin: 0.9 },
    /** A drawer slid out: the camera rises to look down into it. */
    open: { pitch: 56, lens: 50, box: { min: [-shotBox.x, 0, CHEST.front - 0.1], max: [shotBox.x, above - 0.2, CHEST.front + CHEST.open + 0.01] }, margin: 0.94 },
    /** Down on the chest top, at the pad and what it hides. */
    top: { pitch: 40, lens: 50, box: { min: [-shotBox.x, CHEST.height - 0.02, CHEST.front - CHEST.depth], max: [shotBox.x, above - 0.1, CHEST.front + 0.02] }, margin: 0.94 },
  } satisfies Record<string, Shot>;
}

export function chestShot(drawers: Drawers, easel: Shot, above: number): Shot {
  const shots = chestShots(above);
  if (drawers.open === "under-pad") return shots.top;
  if (drawers.open) return shots.open;
  return drawers.view === "drawers" ? shots.drawers : easel;
}

function useWoodKit(wood: [Material, Material], palette: Palette) {
  return useMemo(() => ({ wood, palette }), [wood, palette]);
}

/** The case: top, ends, the stile between the banks, the plinth set back, and a dark cavity behind the drawers. */
function Carcass({ palette }: { palette: Palette }) {
  const z = CHEST.front - CHEST.depth / 2;
  const sides = CHEST.height - CHEST.top;
  return (
    <>
      <Board size={[CHEST.width + 0.012, CHEST.top, CHEST.depth + 0.008]} at={[0, CHEST.height - CHEST.top / 2, z + 0.004]} grain="x" shift={[0.31, 0.6]} />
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

/** The label holder every plan chest drawer carries: a nickel frame with a card in it, and a lip below it to pull by. */
function LabelHolder({ palette, label }: { palette: Palette; label?: CanvasTexture }) {
  const parts = useMemo(
    () => ({
      frame: new RoundedBoxGeometry(0.074, 0.032, 0.0016, 1, 0.0006),
      lip: new RoundedBoxGeometry(0.074, 0.007, 0.014, 2, 0.002),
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
      <Inked geometry={parts.lip} colour={palette.sheetShade} line={palette.line} receive={false} position={[0, -0.0195, 0.006]} />
    </group>
  );
}

/** The desk's escutcheon and keyhole, and the key left in the lock once it has opened. */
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
 * One drawer: front, label holder, lock on a top drawer, the box behind, and what lies in it. Slides and rattles as the
 * desk's do. The box and its contents are drawn only while the drawer is open or moving: shut, nothing of them shows.
 */
function ChestDrawer({
  at,
  index,
  open,
  lock,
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
  rattle: number;
  palette: Palette;
  label?: CanvasTexture;
  onPress: (event: ThreeEvent<MouseEvent>) => void;
  children?: ReactNode;
}) {
  const group = useRef<Group>(null);
  const box = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const target = open ? CHEST.open : 0;
  const shown = useRef(target);
  const rattled = useRef({ count: rattle, at: -Infinity });
  useEffect(() => invalidate(), [target, invalidate]);
  useEffect(() => {
    if (rattle === rattled.current.count) return;
    rattled.current = { count: rattle, at: performance.now() };
    invalidate();
  }, [rattle, invalidate]);
  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const next = shown.current + (target - shown.current) * Math.min(1, Math.min(delta, MAX_STEP) * 9);
    shown.current = Math.abs(target - next) < 0.0005 ? target : next;
    const t = (performance.now() - rattled.current.at) / 1000 / RATTLE.seconds;
    const shake = t >= 0 && t < 1 ? RATTLE.travel * Math.abs(Math.sin(t * Math.PI * RATTLE.shakes)) * (1 - t) : 0;
    node.position.z = at[2] + shown.current + shake;
    if (box.current) box.current.visible = shown.current > 0 || target > 0;
    if (shown.current !== target || shake !== 0) invalidate();
  });
  const boxH = FRONT_H - 0.014;
  const boxY = -FRONT_H / 2 + 0.004 + boxH / 2;
  const sideX = FRONT_W / 2 - 0.008 - CHEST.side / 2;
  const boxZ = -CHEST.face - LENGTH / 2;
  return (
    <group ref={group} position={[at[0], at[1], at[2]]}>
      <group onClick={onPress}>
        <Board size={[FRONT_W, FRONT_H, CHEST.face]} at={[0, 0, -CHEST.face / 2]} grain="x" shift={[index * 0.17, index * 0.11]} r={0.002} />
        <LabelHolder palette={palette} label={label} />
        {lock && <Lock palette={palette} keyed={lock === "keyed"} x={Math.sign(at[0]) * 0.098} />}
      </group>
      <group ref={box} visible={open}>
        <Board size={[CHEST.side, boxH, LENGTH]} at={[-sideX, boxY, boxZ]} grain="z" crease={false} />
        <Board size={[CHEST.side, boxH, LENGTH]} at={[sideX, boxY, boxZ]} grain="z" crease={false} />
        <Board size={[2 * sideX - CHEST.side, boxH, CHEST.side]} at={[0, boxY, -CHEST.face - LENGTH + CHEST.side / 2]} grain="x" crease={false} />
        <Board size={[2 * sideX + CHEST.side, 0.005, LENGTH]} at={[0, boxY - boxH / 2 + 0.0025, boxZ]} grain="x" crease={false} hull={false} />
        <group position={[0, boxY - boxH / 2 + 0.005, 0]}>{children}</group>
      </group>
    </group>
  );
}

type Item = { key: string; folder: boolean; press: () => void };

/** What lies in an open drawer, case files under cards, each a little offset so every one shows an edge to press. */
function Contents({
  drawer,
  palette,
  textures,
  items,
  onRead,
  onTake,
}: {
  drawer: Extract<Drawer, { locked: false }>;
  palette: Palette;
  textures: Map<string, CanvasTexture>;
  items: RefObject<Map<string, Group>>;
  onRead: (slug: string) => void;
  onTake: (key: string) => void;
}) {
  const things: Item[] = [
    ...drawer.caseFiles.map((caseFile) => ({ key: caseKey(caseFile.slug), folder: true, press: () => onRead(caseFile.slug) })),
    ...drawer.sheets.map((sheet) => ({ key: findKey(sheet.id), folder: false, press: () => onTake(findKey(sheet.id)) })),
  ];
  let rise = 0;
  return (
    <group position={[0, 0, -CHEST.face - 0.056 - (FOLDER.depth * ITEM) / 2]}>
      {things.map((thing, index) => {
        const y = rise;
        rise += (thing.folder ? 2 * FOLDER.board + FOLDER.papers : SHEET.thickness) * ITEM;
        return (
          <group
            key={thing.key}
            ref={(node) => {
              if (node) items.current.set(thing.key, node);
              else items.current.delete(thing.key);
            }}
            position={[index * 0.006 - (things.length - 1) * 0.003, y, -index * 0.03]}
            rotation={[0, (index % 2 ? 1 : -1) * 0.02, 0]}
            scale={ITEM}
            onClick={(event) => {
              event.stopPropagation();
              if (event.delta <= 6) thing.press();
            }}
          >
            {thing.folder ? (
              <CaseFolder palette={palette} cover={textures.get(thing.key)} position={[0, 0, 0]} />
            ) : (
              <Card palette={palette} texture={textures.get(thing.key)} />
            )}
          </group>
        );
      })}
    </group>
  );
}

/** A hidden puzzle's card lying flat, the desk's sheet at desk size. */
function Card({ palette, texture }: { palette: Palette; texture?: CanvasTexture }) {
  return (
    <group position={[0, SHEET.thickness / 2, 0]}>
      <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} />
      {texture && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness / 2 + 0.0002, 0]}>
          <planeGeometry args={[SHEET.width, SHEET.depth]} />
          <meshToonMaterial map={texture} gradientMap={paperRamp()} />
        </mesh>
      )}
    </group>
  );
}

function SlidingPad({ palette, page, open, onPress }: { palette: Palette; page?: CanvasTexture; open: boolean; onPress: () => void }) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const shown = useRef(open ? 1 : 0);
  useEffect(() => invalidate(), [open, invalidate]);
  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const target = open ? 1 : 0;
    const next = shown.current + (target - shown.current) * Math.min(1, Math.min(delta, MAX_STEP) * 9);
    shown.current = Math.abs(target - next) < 0.002 ? target : next;
    node.position.x = PAD_AT[0] - PAD_SLIDE * shown.current;
    if (shown.current !== target) invalidate();
  });
  return (
    <group
      ref={group}
      position={[...PAD_AT]}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 6) onPress();
      }}
    >
      <CalendarPad palette={palette} page={page} position={[0, 0, 0]} />
    </group>
  );
}

export type ChestHandlers = {
  onLook: () => void;
  onPress: (place: DeskPlace, locked: boolean) => void;
  onRead: (slug: string) => void;
  onTake: (key: string) => void;
  onOpen: (key: string) => void;
  onAnchors: (anchors: string) => void;
};

const forward = new Vector3();
const up = new Vector3();

/** The held card (T217's numbers): 0.7 m in front of the camera, square to it, at most 0.86 of the canvas wide. */
function heldPose(camera: PerspectiveCamera, size: { width: number; height: number }, out: { position: Vector3; quaternion: Quaternion; scale: number }) {
  const distance = 0.7;
  const height = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
  forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  out.position.copy(camera.position).addScaledVector(forward, distance).addScaledVector(up, height * 0.07);
  out.quaternion.copy(camera.quaternion);
  out.scale = Math.min((0.86 * height * camera.aspect) / SHEET.width, (0.55 * height) / SHEET.depth);
}

const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
const ease = (u: number) => 1 - (1 - u) ** 3;
type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
const newPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 });

/**
 * A card taken from a drawer or from under the pad: it rises from where it lay to the camera, square to it, in 260 ms,
 * and hides where it lay. A press on it opens its puzzle.
 */
function Held({ held, items, textures, palette, onOpen }: { held: string | null; items: RefObject<Map<string, Group>>; textures: Map<string, CanvasTexture>; palette: Palette; onOpen: (key: string) => void }) {
  const group = useRef<Group>(null);
  const poses = useRef({ from: newPose(), to: newPose() });
  const started = useRef(0);
  const shown = useRef<string | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [held, invalidate]);
  useFrame((state) => {
    const node = group.current;
    const { from, to } = poses.current;
    items.current.forEach((item, key) => {
      item.visible = key !== held;
    });
    if (!node) return;
    if (held !== shown.current) {
      shown.current = held;
      const source = held ? items.current.get(held) : null;
      if (source) {
        source.updateWorldMatrix(true, false);
        source.matrixWorld.decompose(from.position, from.quaternion, new Vector3());
        from.quaternion.multiply(flat);
        from.scale = (source.getWorldScale(new Vector3()).x * (source.userData.width ?? SHEET.width)) / SHEET.width;
      }
      started.current = performance.now();
    }
    node.visible = held !== null;
    if (!held) return;
    heldPose(state.camera as PerspectiveCamera, state.size, to);
    const u = Math.min(1, (performance.now() - started.current) / 260);
    const e = ease(u);
    node.position.lerpVectors(from.position, to.position, e);
    node.quaternion.slerpQuaternions(from.quaternion, to.quaternion, e);
    node.scale.setScalar(from.scale + (to.scale - from.scale) * e);
    if (u < 1) state.invalidate();
  });
  const texture = held ? textures.get(`held:${held}`) ?? textures.get(held) : undefined;
  return (
    <group
      ref={group}
      visible={false}
      onClick={(event) => {
        event.stopPropagation();
        if (held && event.delta <= 6) onOpen(held);
      }}
    >
      <Block size={[SHEET.width, SHEET.depth, 0.0012]} colour={palette.sheet} line={palette.line} receive={false} />
      {texture && (
        <mesh position={[0, 0, 0.0007]}>
          <planeGeometry args={[SHEET.width, SHEET.depth]} />
          <meshBasicMaterial map={texture} />
        </mesh>
      )}
    </group>
  );
}

const projected = new Vector3();
const REST_MS = 250;

/**
 * Where things are on screen as fractions of the canvas, published once the frames have stopped for 250 ms, and
 * cleared when the view changes so nothing reads a place the camera is leaving. The timer is not cleared on unmount:
 * the first frame runs before passive effects, so strict mode's effect replay would clear it and nothing re-arms it.
 */
function Anchors({ drawers, items, held, onAnchors }: { drawers: Drawers; items: RefObject<Map<string, Group>>; held: string | null; onAnchors: (anchors: string) => void }) {
  const last = useRef("");
  const timer = useRef(0);
  const settle = `${drawers.view}:${drawers.open}:${drawers.tried}:${held}`;
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    window.clearTimeout(timer.current);
    last.current = "";
    onAnchors("");
    invalidate();
  }, [settle, onAnchors, invalidate]);
  useFrame(({ camera }) => {
    const at = (key: string, point: Vector3) => {
      point.project(camera);
      return `${key}:${((point.x + 1) / 2).toFixed(3)},${((1 - point.y) / 2).toFixed(3)}`;
    };
    const padX = PAD_AT[0] - (drawers.open === "under-pad" ? PAD_SLIDE : 0);
    const list = [
      at("chest", projected.set(0, CHEST.height / 2, CHEST.front)),
      at("pad", projected.set(padX, CHEST.height + 0.07, PAD_AT[2])),
      ...(Object.entries(DRAWER_OF) as [DeskPlace, readonly [1 | -1, number]][]).map(([place, [side, row]]) => {
        const [x, y, z] = chestDrawerAt(side, row);
        return at(`drawer-${place}`, projected.set(x - side * 0.07, y, z + (drawers.open === place ? CHEST.open : 0)));
      }),
    ];
    items.current.forEach((group, key) => {
      if (key === held) return;
      group.updateWorldMatrix(true, false);
      list.push(at(key, group.localToWorld(projected.set(0, 0.004, -0.05))));
    });
    const next = list.join(" ");
    if (next === last.current) return;
    last.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onAnchors(next), REST_MS);
  });
  return null;
}

/**
 * Direction A, the plan chest: the chest between the raised easel's legs with the six drawers, the calendar pad on its
 * top with the note under it, and the Snowed-In Case's file leaning on the rear leg behind them.
 */
export function PlanChest({
  palette,
  wood,
  drawers: places,
  state,
  held,
  textures,
  trail,
  handlers,
}: {
  palette: Palette;
  wood: [Material, Material];
  drawers: Drawer[];
  state: Drawers;
  held: string | null;
  textures: Map<string, CanvasTexture>;
  trail: boolean;
  handlers: ChestHandlers;
}) {
  const kit = useWoodKit(wood, palette);
  const items = useRef(new Map<string, Group>());
  const atEasel = state.view === "desk" && state.open !== "under-pad";
  const note = places.find((place) => place.place === "under-pad");
  const noteSheet = note && !note.locked ? note.sheets[0] : undefined;
  return (
    <Kit value={kit}>
      <group
        onClick={(event) => {
          if (!atEasel) return;
          event.stopPropagation();
          if (event.delta <= 6) handlers.onLook();
        }}
      >
        <Carcass palette={palette} />
        {(Object.entries(DRAWER_OF) as [DeskPlace, readonly [1 | -1, number]][]).map(([place, [side, row]], index) => {
          const drawer = places.find((candidate) => candidate.place === place);
          if (!drawer) return null;
          const lock = drawer.locked ? "locked" : drawer.keyed ? "keyed" : undefined;
          return (
            <ChestDrawer
              key={place}
              at={chestDrawerAt(side, row)}
              index={index}
              open={state.open === place}
              lock={lock}
              rattle={state.tried === place ? state.rattle : 0}
              palette={palette}
              label={textures.get(`label:${place}`)}
              onPress={(event) => {
                if (atEasel || event.delta > 6) return;
                event.stopPropagation();
                handlers.onPress(place, drawer.locked);
              }}
            >
              {!drawer.locked && (
                <Contents drawer={drawer} palette={palette} textures={textures} items={items} onRead={handlers.onRead} onTake={handlers.onTake} />
              )}
            </ChestDrawer>
          );
        })}
        {noteSheet && (
          <group
            ref={(node) => {
              if (node) items.current.set(findKey(noteSheet.id), node);
              else items.current.delete(findKey(noteSheet.id));
            }}
            position={[...NOTE_AT]}
            userData={{ width: NOTE.width }}
            rotation={[0, 0.09, 0]}
            onClick={(event) => {
              if (state.open !== "under-pad") return;
              event.stopPropagation();
              if (event.delta <= 6) handlers.onTake(findKey(noteSheet.id));
            }}
          >
            <FoundNote palette={palette} face={textures.get(findKey(noteSheet.id))} position={[0, 0, 0]} />
          </group>
        )}
        <SlidingPad palette={palette} page={textures.get("pad")} open={state.open === "under-pad"} onPress={() => handlers.onPress("under-pad", false)} />
      </group>
      {trail && (
        <group position={[...FILE_AT]} rotation={[Math.PI / 2 - FILE_LEAN, 0, 0]}>
          <group position={[0, 0, -TRAIL_FILE.depth / 2]}>
            <TrailFile palette={palette} cover={textures.get("trail")} solved={2} closed={false} />
          </group>
        </group>
      )}
      <Held held={held} items={items} textures={textures} palette={palette} onOpen={handlers.onOpen} />
      <Anchors drawers={state} items={items} held={held} onAnchors={handlers.onAnchors} />
    </Kit>
  );
}
