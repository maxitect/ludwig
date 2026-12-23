"use client";

import { CLOSED_BOOK, restMiddle, SceneCasebook, standingRest, useCoverLabel } from "./scene-casebook";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { SceneCanvas } from "@/components/three/scene-canvas";
import { memo, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BasicShadowMap, type CanvasTexture, type Group, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { BOARD_TURN, CARD_Z, cardSlot, EASEL, EASEL_SHOT, Easel, onBoard, Pin } from "@/components/three/easel";
import { Merged } from "@/components/three/merged";
import { Stillness } from "@/components/three/stillness";
import { useWarmShaders } from "@/components/three/warm";
import { fovOf, FrontalRig } from "@/components/three/frontal";
import { isInk, type Palette } from "@/components/three/palette";
import { CHEST_FRONT, chestDrawerAt } from "@/components/three/plan-chest";
import { paperRamp } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { ShadowGate, useShadowDirty } from "@/components/three/shadow-gate";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import type { DeskSeason } from "@/config/season";
import { atChest, boardCards, type BoardState } from "./board-model";
import { EaselChristmas, useChristmasArt } from "./christmas";
import { TRAIL_FILE, TrailFile } from "./desk-props";
import { CHEST_FILE, type ChestHandlers, chestAnchors, chestShot, EaselChest, useChestArt } from "./chest";
import { CASEBOOK, type Desk, type DeskTrail, type Drawers, type Sheet, TRAIL, trailLine } from "./model";
import { drawLabel, drawNameplate, drawSheet, drawTrailCover, type Faces, readFaces, TITLE } from "./sheet-art";
import { ContextGuard } from "./context-guard";
import { castOffset, copyPose, ease, HAND, heldPose, newPose, type Pose } from "./hand";

const { card: C } = EASEL;

/** The camera's one move, to the chest and back, eased: 700 ms, as the desk's (T217). */
const LOOK_MS = 700;

/** The Casebook's side of the plan chest: 1 its right (the Christmas parcels take its left, T247), -1 its left. */
const BOOK_SIDE: 1 | -1 = 1;

/**
 * The Casebook standing on the floor beside the plan chest, cover out, leaning back on the easel's front leg on its
 * side: the back board's foot 40 mm out from the leg's face, its top edge against the leg, and its inner edge 12 mm
 * past the drawer fronts, so an open drawer's travel never reaches it; turned 10 degrees towards the middle, as a book
 * stood down by hand is. Mirrored by `BOOK_SIDE` alone.
 */
const BOOK_REST = (() => {
  const rake = (EASEL.foot.z - EASEL.head.z) / EASEL.head.y;
  const face = EASEL.foot.z + EASEL.leg.foot / 2;
  const out = 0.04;
  const lean = Math.atan(rake) + Math.asin(out / (CLOSED_BOOK.height * Math.hypot(1, rake)));
  const drawers = chestDrawerAt(1, 0)[0] + CHEST_FRONT.width / 2 + 0.012;
  const x = BOOK_SIDE * (drawers + (BOOK_SIDE > 0 ? CLOSED_BOOK.spine : CLOSED_BOOK.fore));
  return standingRest(x, face + out, lean, (-BOOK_SIDE * 10 * Math.PI) / 180);
})();

/** A card pinned to a board that has just come up drops in from in front of it, 200 ms, 50 ms apart. */
const PINNING = { duration: 200, stagger: 50, out: 0.06, up: 0.02 } as const;

function pinnedPose(index: number, count: number, out: Pose, lift = 0, rise = 0) {
  const slot = cardSlot(index, count);
  onBoard(slot.x, slot.y + rise, CARD_Z + lift, slot.roll, out.position, out.quaternion);
  out.scale = 1;
}

/** A card's move: `pin` drops it onto a board that has just come up, `hand` takes it to the camera or back. */
type Anim = { from: Pose; at: number; key: string; kind: "pin" | "hand" };

export type BoardHandlers = {
  onTake: (card: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onPutBack: () => void;
  onOpen: (card: number) => void;
  /** Opens the Snowed-In Case's file, standing at the easel's foot. */
  onTrail: () => void;
  /** Where the board's cards, the held card, the trail's file and the chest's places are on screen, for tests and tooling. */
  onAnchors: (anchors: string) => void;
};

const projected = new Vector3();
/** A projected point as a fraction of the canvas, `x,y` from its top left. */
const fractionOf = (point: Vector3) => `${((point.x + 1) / 2).toFixed(3)},${((1 - point.y) / 2).toFixed(3)}`;
/** The held card's offset cast is drawing only: a tap on it belongs to the card. */
const noHit = () => null;

const edge = new Vector3();
const edgeTurn = new Quaternion();

/**
 * Each shown card's centre on screen as a fraction of the canvas (`card<i>:x,y`, and `held:x,y`), the centre of the
 * trail's file (`trail:x,y`), and the middles of the board's left and right edges (`board-left`, `board-right`, where
 * the hero sets its board arrows), space-separated.
 */
function anchorsOf(cards: number[], held: number | null, groups: Map<number, Group>, trail: Group | null, camera: PerspectiveCamera) {
  const fraction = () => `${((projected.x + 1) / 2).toFixed(3)},${((1 - projected.y) / 2).toFixed(3)}`;
  const at = (group: Group) => {
    group.updateWorldMatrix(true, false);
    group.localToWorld(projected.set(0, 0, 0)).project(camera);
    return fraction();
  };
  const side = (x: number) => {
    onBoard(x, 0, 0, 0, edge, edgeTurn);
    projected.copy(edge).project(camera);
    return fraction();
  };
  return [
    `board-left:${side(-EASEL.board.width / 2)}`,
    `board-right:${side(EASEL.board.width / 2)}`,
    ...cards.flatMap((card) => {
      const group = groups.get(card);
      return group ? [`${card === held ? "held" : `card${card}`}:${at(group)}`] : [];
    }),
    ...(trail ? [`${TRAIL}:${at(trail)}`] : []),
  ].join(" ");
}

/** The middle of the board's top edge on screen (`board-top:x,y`), read only once the scene is still. */
function boardTop(camera: PerspectiveCamera) {
  onBoard(0, EASEL.board.height / 2, EASEL.board.thickness / 2, 0, edge, edgeTurn);
  return `board-top:${fractionOf(projected.copy(edge).project(camera))}`;
}

/** One card: paper with its printed face and an ink border. */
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

/**
 * The cards of the board on show, pinned in their slots, and the held one up at the camera. A card appears once its
 * face is drawn; on a board that has just come up it is pinned with a short drop. Frames are drawn only while a card
 * moves.
 */
function Cards({
  cards,
  held,
  boardKey,
  palette,
  pinned,
  sharp,
  handlers,
  trail,
  still,
  anchorsRef,
}: {
  trail: RefObject<Group | null>;
  /** The easel framed whole: away from it, at the chest, the cards take no presses. */
  still: boolean;
  /** Where the cards and the file are on screen (`anchorsOf`), written at rest for `Anchors` to publish; null while a card moves. */
  anchorsRef: RefObject<string | null>;
  cards: number[];
  held: number | null;
  boardKey: string;
  palette: Palette;
  pinned: Map<number, CanvasTexture>;
  sharp: { card: number; texture: CanvasTexture } | null;
  handlers: Pick<BoardHandlers, "onTake" | "onOpen">;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const moved = useShadowDirty();
  const groups = useRef(new Map<number, Group>());
  const pins = useRef(new Map<number, Group>());
  const casts = useRef(new Map<number, Group>());
  const anims = useRef(new Map<number, Anim>());
  const current = useRef(new Map<number, Pose>());
  const casting = useRef(new Map<number, boolean>());
  const shownBoard = useRef<string | null>(null);
  const arrivals = useRef(0);
  const target = useMemo(() => newPose(), []);
  const count = cards.length;
  const shown = cards.filter((card) => pinned.has(card) || sharp?.card === card);

  useEffect(() => {
    invalidate();
  }, [held, boardKey, shown.length, invalidate]);

  useFrame((state) => {
    const now = performance.now();
    const camera = state.camera as PerspectiveCamera;
    if (shownBoard.current !== boardKey) {
      const first = shownBoard.current === null;
      shownBoard.current = boardKey;
      anims.current.clear();
      current.current.clear();
      casting.current.clear();
      arrivals.current = first ? -1 : now;
    }
    let moving = false;
    let arriving = 0;
    for (const card of shown) {
      const group = groups.current.get(card);
      if (!group) continue;
      const index = card - cards[0];
      const lifted = held === card;
      if (lifted) heldPose(camera, camera.aspect, target);
      else pinnedPose(index, count, target);
      const key = lifted ? "held" : "board";
      let cur = current.current.get(card);
      let anim = anims.current.get(card);
      if (!cur || !anim) {
        const from = copyPose(target);
        const pinning = arrivals.current >= 0 && !lifted;
        if (pinning) pinnedPose(index, count, from, PINNING.out, PINNING.up);
        cur = copyPose(from);
        anim = {
          from,
          at: pinning ? Math.max(now, arrivals.current + arriving++ * PINNING.stagger) : -1e9,
          key,
          kind: "pin",
        };
        current.current.set(card, cur);
        anims.current.set(card, anim);
      }
      if (anim.key !== key) {
        anim.from = copyPose(cur);
        anim.at = now + (lifted ? HAND.lead : 0);
        anim.key = key;
        anim.kind = "hand";
      }
      const u = Math.min(1, Math.max(0, (now - anim.at) / (anim.kind === "hand" ? HAND.duration : PINNING.duration)));
      const e = ease(u);
      cur.position.lerpVectors(anim.from.position, target.position, e);
      cur.quaternion.slerpQuaternions(anim.from.quaternion, target.quaternion, e);
      cur.scale = anim.from.scale + (target.scale - anim.from.scale) * e;
      group.position.copy(cur.position);
      group.quaternion.copy(cur.quaternion);
      group.scale.setScalar(cur.scale);
      const cast = casts.current.get(card);
      if (cast) {
        const offset = castOffset(camera, state.size.height, cur.scale);
        cast.position.set(offset, -offset, -0.0012);
        cast.visible = lifted && u === 1;
      }
      const pin = pins.current.get(card);
      if (pin) pin.visible = lifted ? u < 0.05 : anim.kind === "hand" || u === 1;
      const resting = !lifted && u === 1;
      if (casting.current.get(card) !== resting) {
        casting.current.set(card, resting);
        group.traverse((node) => {
          node.castShadow = resting;
        });
      }
      if (u < 1) moving = true;
    }
    if (moving) {
      anchorsRef.current = null;
      moved();
      state.invalidate();
    } else anchorsRef.current = anchorsOf(shown, held, groups.current, trail.current, camera);
  });

  return (
    <>
      {shown.map((card) => {
        const slot = cardSlot(card - cards[0], count);
        const pinAt = new Vector3();
        onBoard(slot.x + C.width / 2 - 0.024, slot.y + C.height / 2 - 0.022, CARD_Z + 0.001, 0, pinAt, new Quaternion());
        const texture = (sharp?.card === card ? sharp.texture : undefined) ?? pinned.get(card);
        return (
          <group key={card - cards[0]}>
            <group
              ref={(node) => {
                if (node) groups.current.set(card, node);
                else groups.current.delete(card);
              }}
              onClick={(event: ThreeEvent<MouseEvent>) => {
                if (!still) return;
                event.stopPropagation();
                if (event.delta > 6) return;
                if (held === card) handlers.onOpen(card);
                else handlers.onTake(card);
              }}
            >
              <group
                ref={(node) => {
                  if (node) casts.current.set(card, node);
                  else casts.current.delete(card);
                }}
                visible={false}
              >
                <mesh raycast={noHit}>
                  <planeGeometry args={[C.width, C.height]} />
                  <meshBasicMaterial color={palette.cast} transparent opacity={palette.castOpacity} />
                </mesh>
              </group>
              <Card palette={palette} texture={texture} />
            </group>
            <group
              ref={(node) => {
                if (node) pins.current.set(card, node);
                else pins.current.delete(card);
              }}
              position={pinAt}
              quaternion={BOARD_TURN}
              visible={false}
            >
              <Pin palette={palette} />
            </group>
          </group>
        );
      })}
    </>
  );
}

type Face = { palette: Palette; texture: CanvasTexture };

/**
 * The faces of the cards on show, drawn at 512 x 384 (each card appears as its face is ready) and kept only while their
 * board is up; a face of the old palette stays until its new one is drawn. A face that fails to draw is thrown to the
 * hero's error boundary.
 */
function usePinned(sheets: Sheet[], palette: Palette, faces: Faces) {
  const invalidate = useThree((state) => state.invalidate);
  const [pinned, setPinned] = useState(() => new Map<string, Face>());
  const [failure, setFailure] = useState<Error | null>(null);
  if (failure) throw failure;
  const latest = useRef(pinned);
  useEffect(() => {
    latest.current = pinned;
  }, [pinned]);
  const wantedKey = sheets.map((sheet) => sheet.id).join();
  useEffect(() => {
    const keep = new Set(wantedKey.split(","));
    const wanted = sheets;
    let live = true;
    const draw = (sheet: Sheet) => drawSheet(sheet, palette, faces, { scale: 2, weight: 1.6, title: TITLE.desk, pinned: true });
    /**
     * Before the first frame every card is drawn at once, so their images decode side by side; after it (a turn of the
     * board) one at a time, so no frame waits on several drawings finishing together. Each is pinned as it is ready.
     */
    const together = latest.current.size === 0;
    const drawn = wanted
      .filter((sheet) => latest.current.get(sheet.id)?.palette !== palette)
      .map((sheet) => ({ sheet, canvas: together ? draw(sheet) : null }));
    drawn.forEach(({ canvas }) => canvas?.catch(() => {}));
    (async () => {
      for (const { sheet, canvas } of drawn) {
        const texture = textureOf(await (canvas ?? draw(sheet)));
        if (!live) {
          texture.dispose();
          return;
        }
        setPinned((previous) => {
          const map = new Map<string, Face>();
          previous.forEach((face, id) => {
            if (keep.has(id) && id !== sheet.id) map.set(id, face);
            else face.texture.dispose();
          });
          map.set(sheet.id, { palette, texture });
          return map;
        });
        invalidate();
      }
    })().catch((error: Error) => {
      if (live) setFailure(error);
    });
    return () => {
      live = false;
    };
    // `sheets` is read through `wantedKey`: a new array of the same cards draws nothing new.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedKey, palette, faces, invalidate]);
  useEffect(() => () => latest.current.forEach((face) => face.texture.dispose()), []);
  return pinned;
}

/** The held card's face, redrawn sharp at 1024 x 768; the previous held card's is freed. */
function useSharp(sheet: Sheet | null, palette: Palette, faces: Faces) {
  const invalidate = useThree((state) => state.invalidate);
  const [sharp, setSharp] = useState<{ id: string; palette: Palette; texture: CanvasTexture } | null>(null);
  const id = sheet?.id ?? null;
  useEffect(() => {
    if (!sheet) return;
    let live = true;
    drawSheet(sheet, palette, faces, { scale: 4, weight: 1, title: TITLE.held, pinned: true })
      .then((canvas) => {
        if (!live) return;
        const texture = textureOf(canvas);
        setSharp((previous) => {
          previous?.texture.dispose();
          return { id: sheet.id, palette, texture };
        });
        invalidate();
      })
      .catch(() => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, palette, faces, invalidate]);
  useEffect(() => () => sharp?.texture.dispose(), [sharp]);
  return sharp && sharp.id === id && sharp.palette === palette ? sharp.texture : null;
}

/** The file's cover, drawn once per state and palette; null until drawn, and always null with no trail. */
function useTrailCover(trail: DeskTrail | null, palette: Palette, faces: Faces) {
  const [cover, setCover] = useState<{ palette: Palette; texture: CanvasTexture } | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  if (failure) throw failure;
  useEffect(() => {
    if (!trail) return;
    let live = true;
    drawTrailCover(palette, faces, { ...trail, line: trailLine(trail) })
      .then((canvas) => {
        const texture = textureOf(canvas);
        if (live) setCover({ palette, texture });
        else texture.dispose();
      })
      .catch((error: Error) => {
        if (live) setFailure(error);
      });
    return () => {
      live = false;
    };
  }, [trail, palette, faces]);
  useEffect(() => () => cover?.texture.dispose(), [cover]);
  return trail && cover?.palette === palette ? cover.texture : null;
}

/** The name board's plate, engraved with the player's name once per palette; a plate that fails to draw is thrown to the hero's error boundary. */
function usePlate(name: string, palette: Palette, faces: Faces) {
  const [plate, setPlate] = useState<{ palette: Palette; texture: CanvasTexture } | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  if (failure) throw failure;
  useEffect(() => {
    let live = true;
    drawNameplate(palette, faces, name, EASEL.name.plate)
      .then((canvas) => {
        const texture = textureOf(canvas);
        if (live) setPlate({ palette, texture });
        else texture.dispose();
      })
      .catch((error: Error) => {
        if (live) setFailure(error);
      });
    return () => {
      live = false;
    };
  }, [name, palette, faces]);
  useEffect(() => () => plate?.texture.dispose(), [plate]);
  return plate?.palette === palette ? plate.texture : null;
}

/** The empty desk's one card: a blank sheet that leads to quick play. */
function blankFace(palette: Palette, faces: Faces) {
  return textureOf(
    drawLabel(palette, faces, {
      width: 512,
      height: 384,
      lines: [
        { text: "A BLANK SHEET", size: 46, y: 160 },
        { text: "START A PUZZLE", size: 30, y: 226 },
      ],
    }),
  );
}

/** The chest is built before its art: its labels, pad and finds fill in when drawn, before the first frame. */
const NO_ART = new Map<string, CanvasTexture>();

/**
 * The scene's parts a turn of the board or a pick-up does not change, memoised, so those re-render only the cards and
 * the hand: re-rendering the whole easel on a turn was a 50 ms task on the throttled phone (T291).
 */
const StillRoom = memo(Room);
const StillEasel = memo(Easel);
const StillChristmas = memo(EaselChristmas);
const StillChest = memo(EaselChest);

/** How long the frame loop must stay idle, its last two frames agreeing, before the scene counts as at rest. */
const ANCHORS_REST_MS = 250;

/**
 * Publishes where things are on screen once the scene is at rest: two frames in a row agree (a changed frame asks for
 * one more, as the camera's rig runs after the scene's frame callbacks) and nothing is drawn for 250 ms. Cleared when
 * the camera's look or the hand changes, so nothing reads a place the camera is leaving. The timer is re-armed by each
 * frame rather than cleared on unmount: the first frame can run before passive effects, and strict mode's effect
 * replay would clear it with nothing left to re-arm it (T232).
 */
function Anchors({ settle, read, track, onAnchors }: { settle: string; read: (camera: PerspectiveCamera) => string; track: (stillness: Stillness) => boolean; onAnchors: (anchors: string) => void }) {
  const stillness = useMemo(() => new Stillness(), []);
  const published = useRef("");
  const timer = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    window.clearTimeout(timer.current);
    stillness.reset();
    published.current = "";
    onAnchors("");
    invalidate();
  }, [settle, onAnchors, invalidate, stillness]);
  useFrame(({ camera }) => {
    const still = track(stillness.begin(camera));
    window.clearTimeout(timer.current);
    if (!still) {
      invalidate();
      return;
    }
    const next = read(camera as PerspectiveCamera);
    timer.current = window.setTimeout(() => {
      if (next === published.current) return;
      published.current = next;
      onAnchors(next);
    }, ANCHORS_REST_MS);
  });
  return null;
}

type SceneHandlers = BoardHandlers & ChestHandlers;

function Scene({
  desk,
  season,
  board,
  drawers,
  found,
  palette,
  handlers,
  onReady,
  book,
  ready,
  still,
}: {
  desk: Desk;
  season: DeskSeason;
  board: BoardState;
  drawers: Drawers;
  found: string | null;
  palette: Palette;
  handlers: SceneHandlers;
  onReady: () => void;
  book: boolean;
  ready: boolean;
  still: boolean;
}) {
  const wood = useWood("walnut", "toon", isInk(palette));
  const faces = useMemo(() => readFaces(), []);
  const invalidate = useThree((state) => state.invalidate);
  const group = desk.piles[board.group];
  const cards = useMemo(() => (group ? boardCards(board) : still ? [] : [0]), [board, group, still]);
  const sheets = useMemo(() => (group ? cards.map((card) => group.sheets[card]) : []), [group, cards]);
  const pinned = usePinned(sheets, palette, faces);
  const heldSheet = group && board.held !== null ? group.sheets[board.held] : null;
  const sharp = useSharp(heldSheet, palette, faces);
  const christmas = useChristmasArt(palette, desk.name, season === "christmas");
  const cover = useTrailCover(desk.trail, palette, faces);
  const plate = usePlate(desk.name, palette, faces);
  const chest = useChestArt(desk.drawers, still ? null : desk.streak, palette, faces);
  const label = useCoverLabel(palette, desk.name);
  const file = useRef<Group>(null);
  const items = useRef(new Map<string, Group>());
  const hand = useRef<Group>(null);
  const boardAnchors = useRef<string | null>("");
  const blank = useMemo(() => (group || still ? null : blankFace(palette, faces)), [group, still, palette, faces]);
  useEffect(() => () => blank?.dispose(), [blank]);
  const byCard = useMemo(() => {
    const map = new Map<number, CanvasTexture>();
    if (!group && blank) map.set(0, blank);
    sheets.forEach((sheet, i) => {
      const texture = pinned.get(sheet.id)?.texture;
      if (texture) map.set(cards[i], texture);
    });
    return map;
  }, [cards, sheets, pinned, group, blank]);
  const done =
    Boolean(wood) &&
    cards.every((card) => byCard.has(card)) &&
    (season === null || christmas !== null) &&
    (!desk.trail || cover !== null) &&
    plate !== null &&
    chest !== null &&
    label !== null;
  const read = useCallback(
    (camera: PerspectiveCamera) => {
      const casebook = book ? ` ${CASEBOOK}:${fractionOf(restMiddle(BOOK_REST, projected).project(camera))}` : "";
      return [boardTop(camera), boardAnchors.current, chestAnchors(drawers, items.current, found, hand.current, camera)].join(" ") + casebook;
    },
    [drawers, found, book],
  );
  const lastCards = useRef<string | null>(null);
  /** Whether nothing the anchors read has moved since the last frame: the camera, the chest's finds, the hand, the cards. */
  const track = useCallback((stillness: Stillness) => {
    const still = stillness.addAll(items.current).add(hand.current).still() && boardAnchors.current !== null && boardAnchors.current === lastCards.current;
    lastCards.current = boardAnchors.current;
    return still;
  }, []);

  const warm = useWarmShaders(done);
  useEffect(() => {
    if (!done || !warm) return;
    invalidate();
    const frame = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(frame);
  }, [done, warm, invalidate, onReady]);
  const { onLook, onPress, onRead, onTakeFind, onOpenFind } = handlers;
  const chestHandlers = useMemo(() => ({ onLook, onPress, onRead, onTakeFind, onOpenFind }), [onLook, onPress, onRead, onTakeFind, onOpenFind]);

  if (!wood) return null;
  return (
    <ShadowGate held={!warm}>
      <KeyLight />
      <Merged>
        <StillRoom palette={palette} wall={-0.75} />
        <StillEasel palette={palette} wood={wood} plate={plate ?? undefined} />
        {christmas && <StillChristmas palette={palette} art={christmas} />}
        <StillChest
          palette={palette}
          wood={wood}
          drawers={desk.drawers}
          state={drawers}
          held={found}
          textures={chest ?? NO_ART}
          items={items}
          handRef={hand}
          handlers={chestHandlers}
        />
      </Merged>
      {desk.trail && (
        <group
          position={CHEST_FILE.at}
          rotation={[CHEST_FILE.turn, 0, 0]}
          onClick={(event) => {
            event.stopPropagation();
            if (event.delta <= 6) handlers.onTrail();
          }}
        >
          <group ref={file} position={[0, 0, -TRAIL_FILE.depth / 2]}>
            <TrailFile palette={palette} cover={cover ?? undefined} solved={desk.trail.solved} closed={desk.trail.closed} />
          </group>
        </group>
      )}
      <Cards
        trail={file}
        still={!atChest(drawers)}
        anchorsRef={boardAnchors}
        cards={cards}
        held={board.held}
        boardKey={`${board.group}:${board.page}`}
        palette={palette}
        pinned={byCard}
        sharp={sharp && board.held !== null ? { card: board.held, texture: sharp } : null}
        handlers={handlers}
      />
      {book && <SceneCasebook palette={palette} view="easel" shown={ready} rest={BOOK_REST} label={label ?? undefined} />}
      <Anchors settle={`${board.group}:${board.page}:${board.held}:${drawers.view}:${drawers.open}:${drawers.tried}:${found}`} read={read} track={track} onAnchors={handlers.onAnchors} />
    </ShadowGate>
  );
}

/**
 * The portrait Desk's WebGL scene: T217's drawing board on its easel with one group's cards pinned to it, and the plan
 * chest between its legs holding the desk's drawers (T247). The camera lowers to the chest and looks into it as the
 * `drawers` state says, each move the rig's 700 ms ease.
 */
export default function BoardCanvas({
  desk,
  season,
  board,
  drawers,
  found,
  clear,
  onReady,
  onFailed,
  book,
  ready,
  still = false,
  ...handlers
}: SceneHandlers & {
  /** Whether the hero shows the canvas yet: the book moves, and its pages are laid on it, only once it does. */
  ready: boolean;
  /** The holding poster's render (`scripts/dev/make-scene-posters.mts`): no cards, blank sheet or streak. */
  still?: boolean;
  /** Whether this scene holds the Casebook: the one in shape for the screen (T249, T250). */
  book: boolean;
  desk: Desk;
  season: DeskSeason;
  board: BoardState;
  drawers: Drawers;
  /** The find taken from a drawer or from under the pad into the hand, by its key. */
  found: string | null;
  /** Pixels at the canvas's foot kept clear for the hero's controls. */
  clear: number;
  onReady: () => void;
  onFailed: () => void;
}) {
  const palette = usePalette();
  const shot = useMemo(() => chestShot(drawers), [drawers]);
  if (!palette) return null;
  return (
    <SceneCanvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: BasicShadowMap }}
      gl={{ antialias: true }}
      camera={{ fov: fovOf(EASEL_SHOT.lens), position: [0, 2, 3], near: 0.05, far: 40 }}
      style={{ position: "absolute", inset: 0 }}
      raycaster={{ params: { Line: { threshold: 0.001 }, Points: { threshold: 0.001 }, Mesh: {}, LOD: {}, Sprite: {} } }}
      onPointerMissed={() => handlers.onPutBack()}
    >
      <ContextGuard onLost={onFailed} />
      <FrontalRig shot={shot} duration={LOOK_MS} clear={clear} holdZoom>
        <Scene desk={desk} season={season} board={board} drawers={drawers} found={found} palette={palette} handlers={handlers} onReady={onReady} book={book} ready={ready} still={still} />
      </FrontalRig>
    </SceneCanvas>
  );
}
