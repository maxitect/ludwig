"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { SceneCanvas } from "@/components/three/scene-canvas";
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BasicShadowMap,
  type CanvasTexture,
  Euler,
  type Group,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { DESK, DRAWER_INSIDE, drawerAt, type DrawerDressing, MidCenturyDesk, PLANES } from "@/components/three/desk-model";
import { Merged } from "@/components/three/merged";
import { Stillness } from "@/components/three/stillness";
import { HoldFrames } from "@/components/three/shadow-gate";
import { useWarmShaders } from "@/components/three/warm";
import { fovOf, FrontalRig, type Shot } from "@/components/three/frontal";
import { isInk, type Palette } from "@/components/three/palette";
import { Bishop, paperRamp, Pawn, Pencil, Scaled } from "@/components/three/props";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { textureOf } from "@/components/three/rasterise";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import type { DeskSeason } from "@/config/season";
import { lyingRest, restMiddle, SceneCasebook, useCoverLabel } from "./scene-casebook";
import { CalendarPad, CaseFolder, FOLDER, FoundNote, Nameplate, NAMEPLATE, OutTray, PileTab, TAB, TrailFile } from "./desk-props";
import { DeskChristmas, useChristmasArt } from "./christmas";
import { caseKey, findKey } from "./drawer-list";
import {
  BLANK,
  CASEBOOK,
  type DeskPlace,
  DRAWER_OF,
  type Drawers,
  MAX_SHEETS,
  type OpenDrawer,
  placeOf,
  SHEET,
  sheetJitter,
  shutBy,
  TRAIL,
  trailLine,
  type Desk,
  type Hold,
} from "./model";
import { drawFolder, drawLabel, drawNameplate, drawNote, drawPad, drawPlain, drawSheet, drawTornLabel, drawTrailCover, type Faces, readFaces, TITLE } from "./sheet-art";
import { ContextGuard } from "./context-guard";
import type { Fastening } from "@/config/desk-fastening";

const HALF = DESK.top.width / 2;
/** Wall framed above the desk's back edge: the nameplate, and the band the page's heading is set in. */
const HEADROOM = 0.17;

/** T217's camera: on the centre line, pitched 40 degrees, a 50 mm lens, the whole desk at 0.86 of the frame. */
const SHOT: Shot = {
  pitch: 40,
  lens: 50,
  box: { min: [-HALF, 0, -DESK.top.depth / 2], max: [HALF, DESK.height + HEADROOM, DESK.top.depth / 2 + 0.03] },
  margin: 0.86,
};

/** T217's drawer view: the camera lowered to 8 degrees, the pedestal fronts filling the frame. */
const DRAWERS_SHOT: Shot = {
  pitch: 8,
  lens: 50,
  box: { min: [-HALF, PLANES.pedestalBottom - 0.03, PLANES.front], max: [HALF, DESK.height, PLANES.front + 0.05] },
  margin: 0.9,
};

/** Height framed above the top at the front edge in the open view, so the frame clears the nameplate instead of cutting its name. */
const OPEN_HEADROOM = 0.18;

/** A drawer slid out: the camera pitches back up to look down into it, framing both pedestals and the slide. */
const OPEN_SHOT: Shot = {
  pitch: 36,
  lens: 50,
  box: {
    min: [-HALF, PLANES.pedestalBottom - 0.01, PLANES.front - 0.04],
    max: [HALF, DESK.height + OPEN_HEADROOM, PLANES.front + DESK.drawer.open + 0.01],
  },
  margin: 0.94,
};

/** The camera's one move, eased: 700 ms, the framing interpolated each frame (T217). */
const LOOK_MS = 700;

/** Metres per unit of T214's props (its 2.4-unit sheet is a 297 mm sheet). */
const PROP_UNIT = 0.297 / 2.4;
const TOP = PLANES.topY;

/**
 * The held hand (T214, measured): the front sheet at this share of the canvas, tilted and rolled, with up to three
 * sheets fanned behind it and those already leafed set aside one width to the left. 200 ms, ease-out, staggered.
 * T222 sized it down so the hand and its fan sit inside the hero with margin from 1024 x 768 to 1440 x 900.
 */
const HAND = {
  share: 0.54,
  lift: 0.05,
  distance: 0.45,
  tilt: (8 * Math.PI) / 180,
  roll: (1.5 * Math.PI) / 180,
  duration: 200,
  stagger: 16,
  peek: { right: 24, down: 14, depth: 0.002, visible: 3, fan: (0.9 * Math.PI) / 180 },
  cast: 3,
} as const;

/** Where the dressing stands, in metres from the top's centre: knolled, the masses balanced either side of the piles. */
const DRESSING = {
  casebook: [-0.53, TOP, -0.125],
  pad: [-0.53, TOP, 0.2],
  tray: [0.53, TOP, -0.115],
  pencil: [0.44, TOP, 0.09],
  pawn: [0.49, TOP, 0.235],
  bishop: [0.6, TOP, 0.22],
  note: [-0.525, TOP, 0.21],
  nameplate: [0, TOP, -0.307],
} as const satisfies Record<string, [number, number, number]>;

/** The Casebook shut on the desk at today's place, its head to the wall, turned a touch as a book put down is. */
const BOOK_REST = lyingRest(DRESSING.casebook, 0.04);

/**
 * While the Snowed-In Case's file lies on the front right corner, the pencil lies along the desk's front edge below it
 * and the pawn and bishop stand back between the nameplate and the tray (T233).
 */
const TRAIL_DRESSING = {
  file: [0.525, TOP, 0.155],
  pencil: [0.5, TOP, 0.315],
  pawn: [0.245, TOP, -0.3],
  bishop: [0.31, TOP, -0.315],
} as const satisfies Record<string, [number, number, number]>;

/** The calendar pad pushed back off what lies under it, and how fast it goes. */
const PAD_SLIDE = { z: -0.015, x: 0.13, rate: 9 } as const;

type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
const newPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 });

const ease = (u: number) => 1 - (1 - u) ** 3;
const flat = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0));
const euler = new Euler();
const turn = new Quaternion();
const right = new Vector3();
const up = new Vector3();
const forward = new Vector3();
/** A sheet lying in its pile: the front sheet on top, the ones after it below, the ones leafed past at the bottom. */
function deskPose(pile: { x: number; z: number }, p: number, s: number, size: number, front: number, out: Pose) {
  const rank = (s - front + size) % size;
  const level = Math.max(0, Math.min(size, MAX_SHEETS) - 1 - rank);
  const { yaw, dx, dz } = sheetJitter(p, s);
  out.position.set(pile.x + dx, TOP + TAB.thickness + (level + 0.5) * SHEET.thickness, pile.z + dz);
  out.quaternion.setFromEuler(euler.set(0, yaw, 0));
  out.scale = 1;
}

/** A held sheet, at a fixed distance in front of the camera and sized from its field of view. */
function heldPose(s: number, front: number, size: number, camera: PerspectiveCamera, canvas: { width: number; height: number }, out: Pose) {
  const visible = 2 * HAND.distance * Math.tan((camera.fov * Math.PI) / 360);
  const perMetre = canvas.height / visible;
  const px = HAND.share * Math.min(canvas.width, canvas.height * (SHEET.width / SHEET.depth));
  const { peek } = HAND;
  right.set(1, 0, 0).applyQuaternion(camera.quaternion);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const fanned = Math.min(size - 1 - front, peek.visible);
  const steps = Math.min(Math.abs(s - front), peek.visible);
  const aside = s < front;
  const across = aside ? -(px + 8) : peek.right * steps;
  const depth = aside ? -peek.depth * (front - s) * 0.25 : peek.depth * steps;
  out.position
    .copy(camera.position)
    .addScaledVector(forward, HAND.distance + depth)
    .addScaledVector(right, (across - (peek.right * fanned) / 2) / perMetre)
    .addScaledVector(up, (-peek.down * (aside ? 0 : steps) + (peek.down * fanned) / 2 + HAND.lift * canvas.height) / perMetre);
  out.scale = px / perMetre / SHEET.width;
  const roll = HAND.roll + (aside ? 0.06 * Math.min(front - s, peek.visible) : -peek.fan * steps);
  out.quaternion.copy(camera.quaternion).multiply(turn.setFromEuler(euler.set(-HAND.tilt, 0, roll))).multiply(flat);
}

/** `key` is the sheet's pile front, negated (less one) while the pile lies on the desk. */
type Anim = { from: Pose; at: number; key: number; held: boolean; leafing: boolean };

type Handlers = {
  onPickUp: (pile: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onPutDown: () => void;
  onOpen: (pile: number, sheet: number) => void;
  onFollow: (key: string) => void;
  onHover: (on: boolean) => void;
  /** Where the piles, the drawers and what is open are on screen (`anchorsOf`), for tests and tooling. */
  onAnchors: (anchors: string) => void;
  onPress: (place: DeskPlace, shut: Fastening | null) => void;
  onRead: (slug: string) => void;
  onLook: (view: Drawers["view"]) => void;
};

const projected = new Vector3();
/** The held sheets' offset casts are drawing only: a press on one belongs to the sheet it falls on. */
const noHit = () => null;

/**
 * Where the piles, the Casebook and, while a pile is held, its front sheet and the sheets either side of it are on
 * screen, as fractions of the canvas (`key:x,y`, space-separated), with the held front sheet's bounds
 * (`held:left,top,right,bottom`). Published when the scene comes to rest.
 */
const anchorAt = (camera: PerspectiveCamera) => (key: string, point: Vector3) => {
  point.project(camera);
  return `${key}:${((point.x + 1) / 2).toFixed(3)},${((1 - point.y) / 2).toFixed(3)}`;
};

function anchorsOf(desk: Desk, hold: Hold, groups: Map<string, Group>, camera: PerspectiveCamera) {
  const at = anchorAt(camera);
  const anchors = desk.piles.map(({ key, x, z }) => at(key, projected.set(x, TOP, z)));
  if (hold.pile !== null) {
    const front = hold.fronts[hold.pile];
    const sheet = (key: string, s: number, x: number) => {
      const group = groups.get(`${hold.pile}:${s}`);
      if (!group?.visible) return;
      group.updateWorldMatrix(true, false);
      anchors.push(at(key, group.localToWorld(projected.set(x, 0, 0))));
    };
    sheet("front", front, 0);
    const group = groups.get(`${hold.pile}:${front}`);
    if (group?.visible) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        group.localToWorld(projected.set((x * SHEET.width) / 2, 0, (z * SHEET.depth) / 2)).project(camera);
        xs.push((projected.x + 1) / 2);
        ys.push((1 - projected.y) / 2);
      }
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      anchors.push(`held:${box.map((v) => v.toFixed(3)).join(",")}`);
    }
    sheet("next", front + 1, SHEET.width / 2 - 0.004);
    sheet("previous", front - 1, SHEET.width / 2 - 0.03);
  }
  return anchors.join(" ");
}

/** Every pile's sheets, posed each frame from the hold: on the desk, or in the hand. Renders only while one moves. */
function Piles({ desk, hold, palette, textures, under, sharp, handlers, anchorsRef }: { desk: Desk; hold: Hold; palette: Palette; textures: Map<string, CanvasTexture>; under: Map<string, CanvasTexture>; sharp: Map<string, CanvasTexture>; handlers: Handlers; anchorsRef: RefObject<string | null> }) {
  const invalidate = useThree((state) => state.invalidate);
  const groups = useRef(new Map<string, Group>());
  const casts = useRef(new Map<string, Group>());
  const anims = useRef(new Map<string, Anim>());
  const current = useRef(new Map<string, Pose>());
  const casting = useRef(new Map<string, boolean>());
  const target = useMemo(() => newPose(), []);
  const ids = useMemo(() => desk.piles.map((pile, p) => pile.sheets.map((_, s) => `${p}:${s}`)), [desk.piles]);
  const holdKey = `${hold.pile}:${hold.fronts.join(",")}`;

  useEffect(() => {
    invalidate();
  }, [holdKey, invalidate]);

  useFrame((state) => {
    const now = performance.now();
    const camera = state.camera as PerspectiveCamera;
    let moving = false;
    for (let p = 0; p < desk.piles.length; p++) {
      const pile = desk.piles[p];
      const size = pile.sheets.length;
      const front = hold.fronts[p];
      const held = hold.pile === p;
      const key = held ? front : -1 - front;
      for (let s = 0; s < size; s++) {
        const id = ids[p][s];
        const group = groups.current.get(id);
        if (!group) continue;
        if (held) heldPose(s, front, size, camera, state.size, target);
        else deskPose(pile, p, s, size, front, target);
        let cur = current.current.get(id);
        let anim = anims.current.get(id);
        if (!cur || !anim) {
          cur = { position: target.position.clone(), quaternion: target.quaternion.clone(), scale: target.scale };
          current.current.set(id, cur);
          anim = { from: { position: cur.position.clone(), quaternion: cur.quaternion.clone(), scale: cur.scale }, at: -1e9, key, held, leafing: false };
          anims.current.set(id, anim);
        }
        if (anim.key !== key) {
          anim.from = { position: cur.position.clone(), quaternion: cur.quaternion.clone(), scale: cur.scale };
          const steps = Math.min(Math.abs(s - front), HAND.peek.visible);
          anim.leafing = anim.held === held;
          anim.at = now + (anim.leafing ? 0 : HAND.stagger * (held ? steps : HAND.peek.visible - steps));
          anim.key = key;
          anim.held = held;
        }
        const u = Math.min(1, Math.max(0, (now - anim.at) / HAND.duration));
        const e = ease(u);
        cur.position.lerpVectors(anim.from.position, target.position, e);
        cur.quaternion.slerpQuaternions(anim.from.quaternion, target.quaternion, e);
        cur.scale = anim.from.scale + (target.scale - anim.from.scale) * e;
        group.position.copy(cur.position);
        group.quaternion.copy(cur.quaternion);
        group.scale.setScalar(cur.scale);
        const away = held && s - front > HAND.peek.visible;
        group.visible = !(away && u === 1);
        const cast = casts.current.get(id);
        if (cast) {
          const perMetre = state.size.height / (2 * HAND.distance * Math.tan((camera.fov * Math.PI) / 360));
          const offset = HAND.cast / perMetre / Math.max(cur.scale, 1e-3);
          cast.position.set(offset, -SHEET.thickness / 2 - 0.0002, offset);
          cast.visible = held && (u === 1 || anim.leafing);
        }
        const resting = !held && u === 1;
        if (casting.current.get(id) !== resting) {
          casting.current.set(id, resting);
          group.traverse((node) => {
            node.castShadow = resting;
          });
        }
        if (u < 1) moving = true;
      }
    }
    if (moving) {
      anchorsRef.current = null;
      state.invalidate();
    } else anchorsRef.current = anchorsOf(desk, hold, groups.current, camera);
  });

  const point = handlers.onHover;

  return (
    <>
      {desk.piles.map((pile, p) => (
        <group key={pile.key}>
          <PileTab
            palette={palette}
            label={textures.get(`tab:${pile.key}`)}
            position={[pile.x - SHEET.width / 2 + TAB.width / 2 + TAB.inset, TOP, pile.z + SHEET.depth / 2]}
            onPress={(event) => {
              event.stopPropagation();
              if (event.delta <= 6 && hold.pile !== p) handlers.onPickUp(p);
            }}
          />
          {pile.sheets.map((sheet, s) => {
            const id = `${p}:${s}`;
            const texture = (hold.pile === p ? sharp.get(sheet.id) : undefined) ?? textures.get(sheet.id) ?? under.get(sheet.id);
            return (
              <group
                key={sheet.id}
                ref={(node) => {
                  if (node) groups.current.set(id, node);
                  else groups.current.delete(id);
                }}
                onPointerOver={(event) => {
                  event.stopPropagation();
                  point(true);
                }}
                onPointerOut={() => point(false)}
                onClick={(event: ThreeEvent<MouseEvent>) => {
                  event.stopPropagation();
                  if (event.delta > 6) return;
                  const front = hold.fronts[p];
                  if (hold.pile !== p) handlers.onPickUp(p);
                  else if (s === front) handlers.onOpen(p, s);
                  else if (s > front) handlers.onNext();
                  else handlers.onPrevious();
                }}
              >
                <group
                  ref={(node) => {
                    if (node) casts.current.set(id, node);
                    else casts.current.delete(id);
                  }}
                  visible={false}
                >
                  <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noHit}>
                    <planeGeometry args={[SHEET.width, SHEET.depth]} />
                    <meshBasicMaterial color={palette.cast} transparent opacity={palette.castOpacity} />
                  </mesh>
                </group>
                <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} />
                {texture && (
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness / 2 + 0.0002, 0]} receiveShadow>
                    <planeGeometry args={[SHEET.width, SHEET.depth]} />
                    <meshToonMaterial map={texture} gradientMap={paperRamp()} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      ))}
    </>
  );
}

/**
 * Each pile's top sheet at desk size, the tab and pad labels and the tray's top sheet, drawn once per palette. The
 * sheets under the top ones follow the first frame (`useUnderSheets`). A drawing that fails
 * is thrown to the hero's error boundary, so the shelves come back. A poster's (`still`) pad shows no streak.
 */
function useArt(desk: Desk, palette: Palette, still: boolean) {
  const [art, setArt] = useState<{ palette: Palette; textures: Map<string, CanvasTexture>; faces: Faces } | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  if (failure) throw failure;
  useEffect(() => {
    let live = true;
    const made = new Map<string, CanvasTexture>();
    (async () => {
      const faces = readFaces();
      const sheets = new Map(desk.piles.map(({ sheets: [top] }) => [top.id, top]));
      /** Every drawing that waits on an image is started at once, so the images decode side by side. */
      const drawings: [string, Promise<HTMLCanvasElement>][] = [...sheets.values()].map((sheet) => [
        sheet.id,
        drawSheet(sheet, palette, faces, { scale: 2, weight: 1.6, title: TITLE.desk }),
      ]);
      drawings.push(["nameplate", drawNameplate(palette, faces, desk.name, NAMEPLATE.plate)]);
      if (desk.trail) drawings.push([TRAIL, drawTrailCover(palette, faces, { ...desk.trail, line: trailLine(desk.trail) })]);
      let number = 0;
      for (const drawer of desk.drawers) {
        if (drawer.locked) {
          if (drawer.fastening === "jam") drawings.push([findKey(drawer.scrap.id), drawTornLabel(drawer.scrap, palette, faces)]);
          continue;
        }
        for (const caseFile of drawer.caseFiles) {
          number += 1;
          drawings.push([caseKey(caseFile.slug), drawFolder(palette, faces, { title: caseFile.title, number, closed: caseFile.closed })]);
        }
        for (const sheet of drawer.sheets) {
          drawings.push([
            findKey(sheet.id),
            drawer.place === "under-pad" ? drawNote(palette, faces, sheet) : drawSheet(sheet, palette, faces, { scale: 2, weight: 1.6, title: TITLE.desk }),
          ]);
        }
      }
      drawings.forEach(([, drawing]) => drawing.catch(() => {}));
      for (const [key, drawing] of drawings) {
        made.set(key, textureOf(await drawing));
        if (!live) return;
      }
      for (const pile of desk.piles) {
        made.set(
          `tab:${pile.key}`,
          textureOf(drawLabel(palette, faces, { width: 736, height: 122, lines: [{ text: pile.label.toUpperCase(), size: 84, y: 66 }] })),
        );
      }
      made.set("pad", textureOf(drawPad(palette, faces, still ? null : desk.streak)));
      made.set("tray", textureOf(drawPlain(palette, faces, `Solved ${desk.solved}`)));
      made.set("blank", textureOf(drawPlain(palette, faces)));
      if (live) setArt({ palette, textures: made, faces });
    })().catch((error: Error) => {
      if (live) setFailure(error);
    });
    return () => {
      live = false;
    };
  }, [desk, palette, still]);
  useEffect(() => () => art?.textures.forEach((texture) => texture.dispose()), [art]);
  return art;
}

/**
 * The sheets under each pile's top one, at desk size, drawn once the scene is `live`: they are covered until their pile
 * is picked up, and the hand draws its own (`useSharp`), so they never hold up the first frame. Their previews are the
 * shelves', which `/casebook` does not have. Those of the last desk stay until the new ones are drawn.
 */
function useUnderSheets(desk: Desk, palette: Palette, faces: Faces | undefined, live: boolean) {
  const [under, setUnder] = useState<{ desk: Desk; palette: Palette; textures: Map<string, CanvasTexture> } | null>(null);
  const drawn = under?.desk === desk && under.palette === palette;
  useEffect(() => {
    if (!faces || !live || drawn) return;
    let current = true;
    const made = new Map<string, CanvasTexture>();
    (async () => {
      const tops = new Set(desk.piles.map(({ sheets: [top] }) => top.id));
      const sheets = new Map(desk.piles.flatMap((pile) => pile.sheets.filter(({ id }) => !tops.has(id)).map((sheet) => [sheet.id, sheet])));
      for (const sheet of sheets.values()) {
        const drawing = await drawSheet(sheet, palette, faces, { scale: 2, weight: 1.6, title: TITLE.desk });
        if (!current) return;
        made.set(sheet.id, textureOf(drawing));
      }
      setUnder({ desk, palette, textures: made });
    })().catch(() => {});
    return () => {
      current = false;
    };
  }, [desk, palette, faces, live, drawn]);
  useEffect(() => () => under?.textures.forEach((texture) => texture.dispose()), [under]);
  return under?.palette === palette ? under.textures : EMPTY;
}

type Sharp = { palette: Palette | null; map: Map<string, CanvasTexture> };

const EMPTY = new Map<string, CanvasTexture>();

/**
 * The held pile's front sheet and its neighbours, redrawn sharp (1024 x 768, or 1280 x 960 on a 2x display). Sheets
 * that leave that window, and every sheet of an old palette, are freed as new ones arrive.
 */
function useSharp(desk: Desk, hold: Hold, palette: Palette, faces: Faces | undefined) {
  const dpr = useThree((state) => state.viewport.dpr);
  const invalidate = useThree((state) => state.invalidate);
  const [sharp, setSharp] = useState<Sharp>(() => ({ palette: null, map: new Map() }));
  const latest = useRef(sharp);
  useEffect(() => {
    latest.current = sharp;
  }, [sharp]);
  const pile = hold.pile === null ? null : desk.piles[hold.pile];
  const front = hold.pile === null ? 0 : hold.fronts[hold.pile];
  const wantedKey = pile
    ? pile.sheets
        .slice(Math.max(0, front - 1), front + 1 + HAND.peek.visible)
        .map((sheet) => sheet.id)
        .join()
    : "";
  useEffect(() => {
    if (!faces || !pile || !wantedKey) return;
    const keep = new Set(wantedKey.split(","));
    let live = true;
    (async () => {
      for (const sheet of pile.sheets.filter(({ id }) => keep.has(id))) {
        const known = latest.current;
        if (known.palette === palette && known.map.has(sheet.id)) continue;
        const texture = textureOf(await drawSheet(sheet, palette, faces, { scale: dpr > 1.5 ? 5 : 4, weight: 1, title: TITLE.held }));
        if (!live) {
          texture.dispose();
          return;
        }
        setSharp((previous) => {
          const map = new Map<string, CanvasTexture>();
          previous.map.forEach((old, id) => {
            if (previous.palette === palette && keep.has(id)) map.set(id, old);
            else old.dispose();
          });
          map.set(sheet.id, texture);
          return { palette, map };
        });
        invalidate();
      }
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [pile, wantedKey, palette, faces, dpr, invalidate]);
  return sharp.palette === palette ? sharp.map : EMPTY;
}

/** The empty desk: one blank sheet with the pencil on it, leading to quick play. */
function BlankSheet({ palette, texture, onPress }: { palette: Palette; texture?: CanvasTexture; onPress: () => void }) {
  return (
    <group
      position={[0, TOP + SHEET.thickness / 2, 0.02]}
      rotation={[0, -0.03, 0]}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 6) onPress();
      }}
    >
      <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} />
      {texture && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness / 2 + 0.0002, 0]} receiveShadow>
          <planeGeometry args={[SHEET.width, SHEET.depth]} />
          <meshToonMaterial map={texture} gradientMap={paperRamp()} />
        </mesh>
      )}
      <Scaled by={PROP_UNIT * 0.95} position={[-0.02, SHEET.thickness / 2, 0.03]} rotation={[0, 0.35, 0]}>
        <Pencil palette={palette} position={[0, 0, 0]} />
      </Scaled>
    </group>
  );
}

/** One drawer's things lying on its floor, a little offset so each shows an edge to press: case files over sheets. */
function DrawerContents({ drawer, open, palette, textures, handlers, items }: { drawer: OpenDrawer; open: boolean; palette: Palette; textures: Map<string, CanvasTexture>; handlers: Handlers; items: RefObject<Map<string, Group>> }) {
  const things = [
    ...drawer.sheets.map((sheet) => ({ key: findKey(sheet.id), press: () => handlers.onFollow(findKey(sheet.id)), folder: false })),
    ...drawer.caseFiles.map((caseFile) => ({ key: caseKey(caseFile.slug), press: () => handlers.onRead(caseFile.slug), folder: true })),
  ];
  let rise = 0;
  return (
    <group position={[0, DRAWER_INSIDE.floor, DRAWER_INSIDE.front - FOLDER.depth / 2 - 0.035]}>
      {things.map((thing, index) => {
        const y = rise;
        rise += thing.folder ? 2 * FOLDER.board + FOLDER.papers : SHEET.thickness;
        const { yaw } = sheetJitter(7, index);
        return (
          <group
            key={thing.key}
            ref={(node) => {
              if (node && open) items.current.set(thing.key, node);
              else items.current.delete(thing.key);
            }}
            position={[index * 0.004 - (things.length - 1) * 0.002, y, -index * 0.026]}
            rotation={[0, yaw * 0.4, 0]}
            onPointerOver={(event) => {
              event.stopPropagation();
              handlers.onHover(true);
            }}
            onPointerOut={() => handlers.onHover(false)}
            onClick={(event) => {
              event.stopPropagation();
              if (event.delta <= 6) thing.press();
            }}
          >
            {thing.folder ? (
              <CaseFolder palette={palette} cover={textures.get(thing.key)} position={[0, 0, 0]} />
            ) : (
              <group position={[0, SHEET.thickness / 2, 0]}>
                <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} />
                {textures.get(thing.key) && (
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness / 2 + 0.0002, 0]}>
                    <planeGeometry args={[SHEET.width, SHEET.depth]} />
                    <meshToonMaterial map={textures.get(thing.key)} gradientMap={paperRamp()} />
                  </mesh>
                )}
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** The calendar pad, which slides back when pressed to show what was tucked under it. */
function SlidingPad({ palette, page, open, onPress, onHover }: { palette: Palette; page?: CanvasTexture; open: boolean; onPress: () => void; onHover: (on: boolean) => void }) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const shown = useRef(open ? 1 : 0);
  useEffect(() => invalidate(), [open, invalidate]);
  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const target = open ? 1 : 0;
    const next = shown.current + (target - shown.current) * Math.min(1, Math.min(delta, 1 / 30) * PAD_SLIDE.rate);
    shown.current = Math.abs(target - next) < 0.002 ? target : next;
    node.position.set(DRESSING.pad[0] + PAD_SLIDE.x * shown.current, DRESSING.pad[1], DRESSING.pad[2] + PAD_SLIDE.z * shown.current);
    if (shown.current !== target) invalidate();
  });
  return (
    <group
      ref={group}
      position={[...DRESSING.pad]}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 6) onPress();
      }}
    >
      <CalendarPad palette={palette} page={page} position={[0, 0, 0]} />
    </group>
  );
}

/** How long the frame loop must stay idle before the scene counts as at rest. */
const ANCHORS_REST_MS = 250;

/**
 * Publishes where things are on screen once the frames stop: the piles (from `Piles`), the Casebook, the pad, each
 * drawer front, and whatever is open. Only once two frames in a row agree (a changed frame asks for one more) and the
 * demand loop has then drawn nothing for a while, so a moving camera neither re-renders the hero every frame nor
 * publishes a position it is still passing through, even when a frame stalls mid-move.
 */
function Anchors({ piles, items, drawers, trail, onAnchors }: { piles: RefObject<string | null>; items: RefObject<Map<string, Group>>; drawers: Drawers; trail: boolean; onAnchors: (anchors: string) => void }) {
  const published = useRef("");
  const lastPiles = useRef<string | null>(null);
  const stillness = useMemo(() => new Stillness(), []);
  const timer = useRef(0);
  const settle = `${drawers.view}:${drawers.open}:${drawers.tried}`;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    window.clearTimeout(timer.current);
    published.current = "";
    lastPiles.current = null;
    stillness.reset();
    onAnchors("");
  }, [settle, onAnchors, stillness]);
  useFrame(({ camera, invalidate }) => {
    const still = stillness.begin(camera).addAll(items.current).still() && piles.current !== null && piles.current === lastPiles.current;
    lastPiles.current = piles.current;
    window.clearTimeout(timer.current);
    if (!still) {
      invalidate();
      return;
    }
    const at = anchorAt(camera as PerspectiveCamera);
    const list = [
      piles.current,
      at(CASEBOOK, restMiddle(BOOK_REST, projected)),
      at("pad", projected.set(DRESSING.pad[0], TOP + 0.07, DRESSING.pad[2])),
      at("nameplate", projected.set(DRESSING.nameplate[0], TOP + NAMEPLATE.height / 2, DRESSING.nameplate[2])),
      trail ? at(TRAIL, projected.set(TRAIL_DRESSING.file[0] - 0.04, TOP + 0.006, TRAIL_DRESSING.file[2])) : "",
      ...(Object.entries(DRAWER_OF) as [DeskPlace, readonly [1 | -1, number]][]).map(([place, [side, row]]) => {
        const [x, y, z] = drawerAt(side, row);
        return at(`drawer-${place}`, projected.set(x + side * 0.1, y, z + (drawers.open === place ? DESK.drawer.open : 0)));
      }),
    ];
    items.current.forEach((group, key) => {
      group.updateWorldMatrix(true, false);
      list.push(at(key, group.localToWorld(projected.set(0, 0, 0))));
    });
    const next = list.filter(Boolean).join(" ");
    timer.current = window.setTimeout(() => {
      if (next === published.current) return;
      published.current = next;
      onAnchors(next);
    }, ANCHORS_REST_MS);
  });
  return null;
}

function Scene({ desk, season, hold, drawers, palette, handlers, onReady, book, ready, live, still }: { desk: Desk; season: DeskSeason; hold: Hold; drawers: Drawers; palette: Palette; handlers: Handlers; onReady: () => void; book: boolean; ready: boolean; live: boolean; still: boolean }) {
  const wood = useWood("walnut", "toon", isInk(palette));
  const art = useArt(desk, palette, still);
  const cover = useCoverLabel(palette, desk.name);
  const christmas = useChristmasArt(palette, desk.name, season === "christmas");
  const under = useUnderSheets(desk, palette, art?.faces, live);
  const sharp = useSharp(desk, hold, palette, art?.faces);
  const invalidate = useThree((state) => state.invalidate);
  const done = Boolean(wood && art && cover && (season === null || christmas));
  const pileAnchors = useRef<string | null>("");
  const items = useRef(new Map<string, Group>());
  const { onPress, onHover } = handlers;
  const byPlace = useMemo(() => new Map(desk.drawers.map((drawer) => [drawer.place, drawer])), [desk.drawers]);
  /** The scene is built before its art: the sheets, labels and plate fill in when drawn, before the first frame. */
  const textures = art?.textures ?? EMPTY;
  const dressing = useCallback(
    (side: 1 | -1, row: number): DrawerDressing | undefined => {
      const place = placeOf(side, row);
      const drawer = place ? byPlace.get(place) : undefined;
      if (!place) return undefined;
      const shut = drawer ? shutBy(drawer) : null;
      const presses = drawers.tried === place ? drawers.rattle : 0;
      const pulls = drawers.pulls[place] ?? 0;
      const scrap = drawer?.locked && drawer.fastening === "jam" ? findKey(drawer.scrap.id) : null;
      return {
        jam: scrap
          ? {
              pulls,
              presses,
              label: textures.get(scrap),
              labelRef: (node) => {
                if (node) items.current.set(scrap, node);
                else items.current.delete(scrap);
              },
              onTake: () => handlers.onFollow(scrap),
            }
          : undefined,
        lock: row === 0 && drawer ? (drawer.locked ? (drawer.fastening === "lock" ? "locked" : undefined) : drawer.keyed ? "keyed" : undefined) : undefined,
        rattle: presses,
        onHover,
        onPress: (event) => {
          event.stopPropagation();
          if (event.delta <= 6) onPress(place, shut);
        },
        contents:
          drawer && !drawer.locked ? (
            <DrawerContents drawer={drawer} open={drawers.open === place} palette={palette} textures={textures} handlers={handlers} items={items} />
          ) : undefined,
      };
    },
    [byPlace, textures, drawers.tried, drawers.rattle, drawers.pulls, drawers.open, onHover, onPress, palette, handlers, items],
  );

  const warm = useWarmShaders(done);
  useEffect(() => {
    if (!done || !warm) return;
    invalidate();
    const frame = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(frame);
  }, [done, warm, invalidate, onReady]);

  if (!wood) return null;
  const empty = desk.piles.length === 0;
  const placed = desk.trail ? TRAIL_DRESSING : DRESSING;
  const openDrawer = drawers.open ? DRAWER_OF[drawers.open] : undefined;
  const underPad = byPlace.get("under-pad");
  return (
    <>
      {!warm && <HoldFrames />}
      <KeyLight />
      <Merged>
        <Room palette={palette} />
        <MidCenturyDesk palette={palette} wood={wood} open={openDrawer ?? null} dressing={dressing} />
        <Nameplate palette={palette} wood={wood} face={textures.get("nameplate")} position={[...DRESSING.nameplate]} />
        {christmas && <DeskChristmas palette={palette} art={christmas} nameplate={[...DRESSING.nameplate]} plateWidth={NAMEPLATE.width} top={TOP} />}
        <OutTray palette={palette} count={desk.tray} top={desk.tray > 0 ? textures.get("tray") : undefined} position={[...DRESSING.tray]} />
        {!still && (
          <>
            <Scaled by={PROP_UNIT * 0.6} position={[...placed.pawn]}>
              <Pawn palette={palette} position={[0, 0, 0]} />
            </Scaled>
            <Scaled by={PROP_UNIT * 0.6} position={[...placed.bishop]}>
              <Bishop palette={palette} position={[0, 0, 0]} />
            </Scaled>
          </>
        )}
        {!still && !empty && (
          <Scaled by={PROP_UNIT * 0.95} position={[...placed.pencil]} rotation={desk.trail ? [0, 0.04, 0] : undefined}>
            <Pencil palette={palette} position={[0, 0, 0]} />
          </Scaled>
        )}
      </Merged>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, TOP + 0.0001, 0]}
        onClick={(event) => {
          event.stopPropagation();
          if (event.delta <= 6) handlers.onPutDown();
        }}
      >
        <planeGeometry args={[DESK.top.width, DESK.top.depth]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {book && (
        <SceneCasebook palette={palette} view="desk" shown={ready} rest={BOOK_REST} label={cover ?? undefined} />
      )}
      <SlidingPad
        palette={palette}
        page={textures.get("pad")}
        open={drawers.open === "under-pad"}
        onPress={() => onPress("under-pad", null)}
        onHover={onHover}
      />
      {underPad && !underPad.locked && underPad.sheets[0] && (
        <group
          ref={(node) => {
            const key = findKey(underPad.sheets[0].id);
            if (node && drawers.open === "under-pad") items.current.set(key, node);
            else items.current.delete(key);
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            onHover(true);
          }}
          position={[...DRESSING.note]}
          rotation={[0, 0.22, 0]}
          onPointerOut={() => onHover(false)}
          onClick={(event) => {
            event.stopPropagation();
            if (event.delta > 6) return;
            if (drawers.open === "under-pad") handlers.onFollow(findKey(underPad.sheets[0].id));
            else onPress("under-pad", null);
          }}
        >
          <FoundNote
            palette={palette}
            face={textures.get(findKey(underPad.sheets[0].id))}
            position={[0, 0, 0]}
          />
        </group>
      )}
      {desk.trail && (
        <group
          position={[...TRAIL_DRESSING.file]}
          rotation={[0, -0.05, 0]}
          onPointerOver={(event) => {
            event.stopPropagation();
            onHover(true);
          }}
          onPointerOut={() => onHover(false)}
          onClick={(event) => {
            event.stopPropagation();
            if (event.delta <= 6) handlers.onFollow(TRAIL);
          }}
        >
          <TrailFile palette={palette} cover={textures.get(TRAIL)} solved={desk.trail.solved} closed={desk.trail.closed} />
        </group>
      )}
      {still ? null : empty ? (
        <BlankSheet palette={palette} texture={textures.get("blank")} onPress={() => handlers.onFollow(BLANK)} />
      ) : (
        <Piles desk={desk} hold={hold} palette={palette} textures={textures} under={under} sharp={sharp} handlers={handlers} anchorsRef={pileAnchors} />
      )}
      {/* Last, so its frame callback reads the piles' anchors after they are posed. */}
      <Anchors piles={pileAnchors} items={items} drawers={drawers} trail={Boolean(desk.trail)} onAnchors={handlers.onAnchors} />
    </>
  );
}

/** The Desk's WebGL scene: T217's desk in its room under the frontal camera, with the player's piles on it. */
export default function DeskCanvas({
  desk,
  season,
  hold,
  drawers,
  onReady,
  onFailed,
  book,
  ready,
  live = false,
  still = false,
  ...handlers
}: Handlers & {
  /** Whether the hero shows the canvas yet: the book moves, and its pages are laid on it, only once it does. */
  ready: boolean;
  /** Whether the player is at the desk with the scene showing, not reading the Casebook. */
  live?: boolean;
  /**
   * The holding poster's render (`scripts/dev/make-scene-posters.mts`): no piles, blank sheet, streak, pencil or chess
   * pieces (which stand elsewhere while the trail's file is out), so what the scene adds appears and nothing moves.
   */
  still?: boolean;
  desk: Desk;
  season: DeskSeason;
  hold: Hold;
  drawers: Drawers;
  onReady: () => void;
  onFailed: () => void;
  /** Whether this scene holds the Casebook: the one in shape for the screen (T249, T250). */
  book: boolean;
}) {
  const palette = usePalette();
  if (!palette) return null;
  const shot = drawers.view === "desk" ? SHOT : drawers.open && drawers.open !== "under-pad" ? OPEN_SHOT : DRAWERS_SHOT;
  return (
    <SceneCanvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: BasicShadowMap }}
      gl={{ antialias: true }}
      camera={{ fov: fovOf(SHOT.lens), position: [0, 2, 3], near: 0.05, far: 40 }}
      style={{ position: "absolute", inset: 0 }}
      raycaster={{ params: { Line: { threshold: 0.001 }, Points: { threshold: 0.001 }, Mesh: {}, LOD: {}, Sprite: {} } }}
      onPointerMissed={() => {
        handlers.onPutDown();
        if (drawers.open || drawers.tried) handlers.onLook(drawers.view);
      }}
    >
      <ContextGuard onLost={onFailed} />
      <FrontalRig shot={shot} duration={LOOK_MS}>
        <Scene desk={desk} season={season} hold={hold} drawers={drawers} palette={palette} handlers={handlers} onReady={onReady} book={book} ready={ready} live={live} still={still} />
      </FrontalRig>
    </SceneCanvas>
  );
}
