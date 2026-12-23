"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { type CanvasTexture, type Group, type Material, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { Kit, LIVE } from "@/components/three/desk-model";
import { EASEL, EASEL_SHOT } from "@/components/three/easel";
import type { Shot } from "@/components/three/frontal";
import type { Palette } from "@/components/three/palette";
import { CHEST, CHEST_FRONT, ChestCarcass, ChestDrawer, chestDrawerAt } from "@/components/three/plan-chest";
import { paperRamp } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { useShadowDirty } from "@/components/three/shadow-gate";
import { FlatLabel } from "@/components/three/desk-jam";
import { LABEL } from "@/components/three/torn-label";
import { Block } from "@/components/three/solid";
import { CalendarPad, CaseFolder, FOLDER, FoundNote, NOTE, TRAIL_FILE } from "./desk-props";
import { atChest } from "./board-model";
import { caseKey, findKey } from "./drawer-list";
import { castOffset, ease, HAND, heldPose, newPose } from "./hand";
import { type DeskPlace, DRAWER_OF, type Drawer, type Drawers, type OpenDrawer, SHEET, type Sheet, shutBy } from "./model";
import { drawFolder, drawLabel, drawNote, drawPad, drawSheet, drawTornLabel, type Faces, TITLE } from "./sheet-art";
import type { Fastening } from "@/config/desk-fastening";

const { card: C } = EASEL;

/** Things in a drawer are drawn at this share of the desk's: an index card and a smaller file, to fit the narrower drawer. */
const ITEM = 0.72;

/** The pad stands at the chest top's front right; pressed, it slides 130 mm in towards the middle and shows the note. */
const PAD_AT = [0.225, CHEST.height, CHEST.front - 0.07] as const;
const PAD_SLIDE = 0.13;
const NOTE_AT = [0.228, CHEST.height, CHEST.front - 0.078] as const;

/**
 * The Snowed-In Case's file stands on the chest top, leaning back 32 degrees, set 100 mm in from the back so its top
 * edge shows a clear gap under the name board. `turn` stands the file's flat model up on its foot edge.
 */
const FILE_LEAN = (32 * Math.PI) / 180;
export const CHEST_FILE = {
  at: [0, CHEST.height, CHEST.front - CHEST.depth + 0.1 + TRAIL_FILE.depth * Math.sin(FILE_LEAN)] as [number, number, number],
  turn: Math.PI / 2 - FILE_LEAN,
};

const ABOVE = EASEL.ledge.y + 0.12;
const SIDE = CHEST.width / 2 + 0.03;

/**
 * The camera's looks at the chest. Lowered to it, the shot frames the chest's width and runs up to the ledge, so on a
 * portrait screen the chest sits in the lower half under the name board rather than over an empty floor. The close-ups
 * (a drawer slid out, the pad lifted) slide sideways onto that drawer's bank or the pad's half of the top, the one
 * exception to the house's centre-line camera, so what they hold fills a phone's width.
 */
const CHEST_SHOTS = {
  drawers: { pitch: 8, lens: 50, box: { min: [-SIDE, 0, CHEST.front - 0.02], max: [SIDE, ABOVE, CHEST.front + 0.03] }, margin: 0.9 },
  top: {
    pitch: 40,
    lens: 50,
    box: { min: [PAD_AT[0] - PAD_SLIDE - 0.09, CHEST.height - 0.01, CHEST.front - 0.2], max: [CHEST.width / 2 + 0.01, CHEST.height + 0.11, CHEST.front + 0.01] },
    margin: 0.94,
  },
} satisfies Record<string, Shot>;

/** A drawer slid out: the camera crosses to its bank and rises to look down into it. */
const OPEN_SHOTS = Object.fromEntries(
  (Object.entries(DRAWER_OF) as [DeskPlace, readonly [1 | -1, number]][]).map(([place, [side, row]]) => {
    const [x, y] = chestDrawerAt(side, row);
    const half = CHEST_FRONT.width / 2 + 0.012;
    const shot: Shot = {
      pitch: 56,
      lens: 50,
      box: { min: [x - half, y - CHEST_FRONT.height / 2, CHEST.front], max: [x + half, y + CHEST_FRONT.height / 2, CHEST.front + CHEST.open + 0.01] },
      margin: 0.94,
    };
    return [place, shot];
  }),
) as Partial<Record<DeskPlace, Shot>>;

/** The easel framed whole, or one of the chest's looks: the board hero's `drawers` state decides. */
export function chestShot(drawers: Drawers): Shot {
  if (drawers.open === "under-pad") return CHEST_SHOTS.top;
  const open = drawers.open && OPEN_SHOTS[drawers.open];
  if (open) return open;
  return drawers.view === "drawers" ? CHEST_SHOTS.drawers : EASEL_SHOT;
}

/** Each drawer's typed card in its label holder, 1 to 6 down the left bank, then the right. */
const NUMERALS = Object.fromEntries(Object.keys(DRAWER_OF).map((place, i) => [place, String(i + 1)]));

/**
 * The chest's art, drawn once per palette: the six label cards, the streak on the pad, the case files' covers, the
 * note and the hidden puzzles' cards, each also at 1024 x 768 for the hand (there are few of them, and drawn here
 * none is rasterised in the frame it is taken). A drawing that fails is thrown to the hero's error boundary.
 */
export function useChestArt(drawers: Drawer[], streak: number | null, palette: Palette, faces: Faces) {
  const [art, setArt] = useState<{ palette: Palette; textures: Map<string, CanvasTexture> } | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  if (failure) throw failure;
  useEffect(() => {
    let live = true;
    const made = new Map<string, CanvasTexture>();
    (async () => {
      for (const [place, numeral] of Object.entries(NUMERALS)) {
        made.set(`label:${place}`, textureOf(drawLabel(palette, faces, { width: 248, height: 88, lines: [{ text: numeral, size: 64, y: 48 }] })));
      }
      made.set("pad", textureOf(drawPad(palette, faces, streak)));
      /** Every drawing is started at once, so their images decode side by side. */
      const drawings: [string, Promise<HTMLCanvasElement>][] = [];
      let number = 0;
      for (const drawer of drawers) {
        if (drawer.locked) {
          if (drawer.fastening === "jam") drawings.push([findKey(drawer.scrap.id), drawTornLabel(drawer.scrap, palette, faces)]);
          continue;
        }
        for (const caseFile of drawer.caseFiles) {
          number += 1;
          drawings.push([caseKey(caseFile.slug), drawFolder(palette, faces, { title: caseFile.title, number, closed: caseFile.closed })]);
        }
        for (const sheet of drawer.sheets) {
          if (drawer.place === "under-pad") {
            drawings.push([findKey(sheet.id), drawNote(palette, faces, sheet)]);
            continue;
          }
          drawings.push([findKey(sheet.id), drawSheet(sheet, palette, faces, { scale: 2, weight: 1.6, title: TITLE.desk })]);
          drawings.push([`held:${findKey(sheet.id)}`, drawSheet(sheet, palette, faces, { scale: 4, weight: 1, title: TITLE.held })]);
        }
      }
      drawings.forEach(([, drawing]) => drawing.catch(() => {}));
      for (const [key, drawing] of drawings) {
        made.set(key, textureOf(await drawing));
        if (!live) break;
      }
      if (live) setArt({ palette, textures: made });
      else made.forEach((texture) => texture.dispose());
    })().catch((error: Error) => {
      made.forEach((texture) => texture.dispose());
      if (live) setFailure(error);
    });
    return () => {
      live = false;
    };
  }, [drawers, streak, palette, faces]);
  useEffect(() => () => art?.textures.forEach((texture) => texture.dispose()), [art]);
  return art?.palette === palette ? art.textures : null;
}

/** A hidden puzzle's card lying flat: the desk's sheet. */
function FlatCard({ palette, texture }: { palette: Palette; texture?: CanvasTexture }) {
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

type JammedDrawer = Extract<Drawer, { fastening: "jam" }>;
type Items = RefObject<Map<string, Group>>;

const register = (items: Items, key: string) => (node: Group | null) => {
  if (node) items.current.set(key, node);
  else items.current.delete(key);
};

/**
 * What lies in an open drawer, case files over cards, each a little offset so every one shows an edge to press. Set
 * 56 mm back, as the drawer's front hides the near part from the camera's look into it.
 */
function Contents({ drawer, open, palette, textures, items, onRead, onTake }: { drawer: OpenDrawer; open: boolean; palette: Palette; textures: Map<string, CanvasTexture>; items: Items; onRead: (slug: string) => void; onTake: (key: string) => void }) {
  const things = [
    ...drawer.sheets.map((sheet) => ({ key: findKey(sheet.id), folder: false, press: () => onTake(findKey(sheet.id)) })),
    ...drawer.caseFiles.map((caseFile) => ({ key: caseKey(caseFile.slug), folder: true, press: () => onRead(caseFile.slug) })),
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
            ref={register(items, thing.key)}
            position={[index * 0.006 - (things.length - 1) * 0.003, y, -index * 0.03]}
            rotation={[0, (index % 2 ? 1 : -1) * 0.02, 0]}
            scale={ITEM}
            userData={{ width: SHEET.width, depth: SHEET.depth, place: drawer.place }}
            onClick={(event) => {
              if (!open) return;
              event.stopPropagation();
              if (event.delta <= 6) thing.press();
            }}
          >
            {thing.folder ? <CaseFolder palette={palette} cover={textures.get(thing.key)} position={[0, 0, 0]} /> : <FlatCard palette={palette} texture={textures.get(thing.key)} />}
          </group>
        );
      })}
    </group>
  );
}

function SlidingPad({ palette, page, open, onPress }: { palette: Palette; page?: CanvasTexture; open: boolean; onPress: () => void }) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const shown = useRef(open ? 1 : 0);
  const moved = useShadowDirty();
  useEffect(() => invalidate(), [open, invalidate]);
  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const target = open ? 1 : 0;
    const next = shown.current + (target - shown.current) * Math.min(1, Math.min(delta, 1 / 30) * 9);
    shown.current = Math.abs(target - next) < 0.002 ? target : next;
    node.position.x = PAD_AT[0] - PAD_SLIDE * shown.current;
    if (shown.current !== target) {
      moved();
      invalidate();
    }
  });
  return (
    <group
      ref={group}
      position={[...PAD_AT]}
      userData={LIVE}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 6) onPress();
      }}
    >
      <CalendarPad palette={palette} page={page} position={[0, 0, 0]} />
    </group>
  );
}

/** Lying flat to standing square to the camera: the held face's normal is the item's up. */
const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
const worldScale = new Vector3();
const noHit = () => null;

/**
 * A find taken from a drawer or from under the pad, as a board card is taken (T218's held card): it rises from where
 * it lay to the camera, square to it, in 260 ms after a 60 ms lead, and hides where it lay. A press on it opens it.
 */
function Held({ handRef, held, scrap, items, textures, palette, onOpen }: { handRef: RefObject<Group | null>; held: string | null; /** The jam's torn label, by its key: held as it is torn, not as a square card. */ scrap: string | null; items: Items; textures: Map<string, CanvasTexture>; palette: Palette; onOpen: (key: string) => void }) {
  const gl = useThree((state) => state.gl);
  /** Every find's and label's art is uploaded as it arrives, so neither opening a drawer nor taking a find waits on an upload. */
  useEffect(() => textures.forEach((texture) => gl.initTexture(texture)), [textures, gl]);
  const cast = useRef<Group>(null);
  const poses = useRef({ from: newPose(), to: newPose() });
  const started = useRef(0);
  const shown = useRef<string | null>(null);
  const [aspect, setAspect] = useState(C.height / C.width);
  const invalidate = useThree((state) => state.invalidate);
  const moved = useShadowDirty();
  useEffect(() => {
    invalidate();
    moved();
  }, [held, invalidate, moved]);
  useFrame((state) => {
    const node = handRef.current;
    const { from, to } = poses.current;
    items.current.forEach((item, key) => {
      item.visible = key !== held;
    });
    if (!node) return;
    if (held !== shown.current) {
      shown.current = held;
      const source = held ? items.current.get(held) : null;
      if (source) {
        const { width = SHEET.width, depth = SHEET.depth } = source.userData as { width?: number; depth?: number };
        source.updateWorldMatrix(true, false);
        source.matrixWorld.decompose(from.position, from.quaternion, worldScale);
        from.quaternion.multiply(flat);
        from.scale = (worldScale.x * width) / C.width;
        if (depth / width !== aspect) setAspect(depth / width);
      }
      started.current = performance.now() + HAND.lead;
    }
    node.visible = held !== null;
    if (!held) return;
    const camera = state.camera as PerspectiveCamera;
    heldPose(camera, camera.aspect, to);
    const u = Math.min(1, Math.max(0, (performance.now() - started.current) / HAND.duration));
    const e = ease(u);
    node.position.lerpVectors(from.position, to.position, e);
    node.quaternion.slerpQuaternions(from.quaternion, to.quaternion, e);
    node.scale.setScalar(from.scale + (to.scale - from.scale) * e);
    if (cast.current) {
      const offset = castOffset(camera, state.size.height, node.scale.x);
      cast.current.position.set(offset, -offset, -0.0012);
      cast.current.visible = u === 1;
    }
    if (u < 1) {
      moved();
      state.invalidate();
    }
  });
  const texture = held ? (textures.get(`held:${held}`) ?? textures.get(held)) : undefined;
  const height = C.width * aspect;
  const torn = held !== null && held === scrap;
  return (
    <group
      ref={handRef}
      visible={false}
      userData={LIVE}
      onClick={(event) => {
        if (!held) return;
        event.stopPropagation();
        if (event.delta <= 6) onOpen(held);
      }}
    >
      <group ref={cast} visible={false}>
        {torn ? (
          <FlatLabel palette={palette} width={C.width} shadow />
        ) : (
          <mesh raycast={noHit}>
            <planeGeometry args={[C.width, height]} />
            <meshBasicMaterial color={palette.cast} transparent opacity={palette.castOpacity} />
          </mesh>
        )}
      </group>
      {torn ? (
        <FlatLabel palette={palette} texture={texture} width={C.width} />
      ) : (
        <Block size={[C.width, height, 0.0012]} colour={palette.sheet} line={palette.line} receive={false} />
      )}
      {texture && !torn && (
        <mesh position={[0, 0, 0.0007]}>
          <planeGeometry args={[C.width, height]} />
          <meshBasicMaterial map={texture} />
        </mesh>
      )}
    </group>
  );
}

export type ChestHandlers = {
  /** A press on the chest from the easel: the camera lowers to it. */
  onLook: () => void;
  onPress: (place: DeskPlace, shut: Fastening | null) => void;
  onRead: (slug: string) => void;
  onTakeFind: (key: string) => void;
  onOpenFind: (key: string) => void;
};

const projected = new Vector3();

/**
 * The chest's places on screen as fractions of the canvas (`chest`, `pad`, `drawer-<place>`, each thing in the open
 * drawer or under the lifted pad by its key, and `held` for a find in the hand), space-separated.
 */
export function chestAnchors(drawers: Drawers, items: Map<string, Group>, held: string | null, hand: Group | null, camera: PerspectiveCamera) {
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
  items.forEach((group, key) => {
    if (key === held || (group.userData.place !== drawers.open && !group.userData.freed)) return;
    group.updateWorldMatrix(true, false);
    list.push(at(key, group.localToWorld(projected.set(0, 0.004, group.userData.freed ? 0 : -0.05))));
  });
  if (held && hand) {
    hand.updateWorldMatrix(true, false);
    list.push(at("held", hand.localToWorld(projected.set(0, 0, 0))));
  }
  return list.join(" ");
}

/**
 * The plan chest between the easel's legs (T232's recommendation): six drawers with the desk's lock and key on the top
 * two, the calendar pad on its top with the note under it, and the find taken from either held up to the camera.
 * `items` collects what lies in the drawers and under the pad, for the anchors.
 */
export function EaselChest({
  palette,
  wood,
  drawers: places,
  state,
  held,
  textures,
  items,
  handRef,
  handlers,
}: {
  palette: Palette;
  wood: [Material, Material];
  drawers: Drawer[];
  state: Drawers;
  held: string | null;
  textures: Map<string, CanvasTexture>;
  items: Items;
  /** The find in the hand, for its `held` anchor. */
  handRef: RefObject<Group | null>;
  handlers: ChestHandlers;
}) {
  const kit = useMemo(() => ({ wood, palette }), [wood, palette]);
  const atEasel = !atChest(state);
  const note = places.find((place): place is OpenDrawer => place.place === "under-pad" && !place.locked);
  const noteSheet: Sheet | undefined = note?.sheets[0];
  const jammed = places.find((place): place is JammedDrawer => place.locked && place.fastening === "jam");
  const scrap = jammed ? findKey(jammed.scrap.id) : null;
  return (
    <Kit value={kit}>
      <group
        onClick={(event) => {
          if (!atEasel) return;
          event.stopPropagation();
          if (event.delta <= 6) handlers.onLook();
        }}
      >
        <ChestCarcass palette={palette} />
        {(Object.entries(DRAWER_OF) as [DeskPlace, readonly [1 | -1, number]][]).map(([place, [side, row]], index) => {
          const drawer = places.find((candidate) => candidate.place === place);
          if (!drawer) return null;
          const open = state.open === place;
          return (
            <ChestDrawer
              key={drawer === jammed ? `jam:${place}` : place}
              at={chestDrawerAt(side, row)}
              index={index}
              open={open}
              lock={drawer.locked ? (drawer.fastening === "lock" ? "locked" : undefined) : drawer.keyed ? "keyed" : undefined}
              jam={
                scrap && drawer === jammed
                  ? {
                      pulls: state.pulls[place] ?? 0,
                      presses: state.tried === place ? state.rattle : 0,
                      label: textures.get(scrap),
                      labelRef: (node) => {
                        if (node) Object.assign(node.userData, { width: LABEL.width, depth: LABEL.length, freed: true });
                        register(items, scrap)(node);
                      },
                      onTake: atEasel ? undefined : () => handlers.onTakeFind(scrap),
                    }
                  : undefined
              }
              rattle={state.tried === place ? state.rattle : 0}
              palette={palette}
              label={textures.get(`label:${place}`)}
              onPress={(event) => {
                if (atEasel || event.delta > 6) return;
                event.stopPropagation();
                handlers.onPress(place, shutBy(drawer));
              }}
            >
              {!drawer.locked && (
                <Contents drawer={drawer} open={open} palette={palette} textures={textures} items={items} onRead={handlers.onRead} onTake={handlers.onTakeFind} />
              )}
            </ChestDrawer>
          );
        })}
        {noteSheet && (
          <group
            ref={register(items, findKey(noteSheet.id))}
            userData={{ width: NOTE.width, depth: NOTE.depth, place: "under-pad", live: true }}
            position={[...NOTE_AT]}
            rotation={[0, 0.09, 0]}
            onClick={(event) => {
              if (state.open !== "under-pad") return;
              event.stopPropagation();
              if (event.delta <= 6) handlers.onTakeFind(findKey(noteSheet.id));
            }}
          >
            <FoundNote palette={palette} face={textures.get(findKey(noteSheet.id))} position={[0, 0, 0]} />
          </group>
        )}
        <SlidingPad palette={palette} page={textures.get("pad")} open={state.open === "under-pad"} onPress={() => handlers.onPress("under-pad", null)} />
      </group>
      <Held handRef={handRef} held={held} scrap={scrap} items={items} textures={textures} palette={palette} onOpen={handlers.onOpenFind} />
    </Kit>
  );
}
