"use client";

import { HeldCasebook } from "./held-casebook";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { BasicShadowMap, type CanvasTexture, type Group, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { BOARD_TURN, CARD_Z, cardSlot, EASEL, EASEL_SHOT, Easel, onBoard, Pin } from "@/components/three/easel";
import { fovOf, FrontalRig } from "@/components/three/frontal";
import { isInk, type Palette } from "@/components/three/palette";
import { paperRamp } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import type { DeskSeason } from "@/config/season";
import { boardCards, type BoardState } from "./board-model";
import { EaselChristmas, useChristmasArt } from "./christmas";
import { TRAIL_FILE, TrailFile } from "./desk-props";
import { type Desk, type DeskTrail, type Sheet, TRAIL, trailLine } from "./model";
import { drawLabel, drawNameplate, drawSheet, drawTrailCover, type Faces, readFaces, TITLE } from "./sheet-art";
import { ContextGuard } from "./context-guard";

const { card: C } = EASEL;

/**
 * The held card (T217, measured): 0.7 m in front of the camera, square to it, 0.9 of the canvas wide, lifted 7 % to
 * clear the controls, with a 4 px hard cast. 260 ms ease-out cubic after a 60 ms lead. A card pinned to a board that
 * has just come up drops in from in front of it, 200 ms, 50 ms apart.
 */
const HAND = { distance: 0.7, share: 0.9, lift: 0.07, duration: 260, lead: 60, cast: 4 } as const;
const PINNING = { duration: 200, stagger: 50, out: 0.06, up: 0.02 } as const;

type Pose = { position: Vector3; quaternion: Quaternion; scale: number };
const newPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 });
const copyPose = (from: Pose): Pose => ({ position: from.position.clone(), quaternion: from.quaternion.clone(), scale: from.scale });
const ease = (u: number) => 1 - (1 - u) ** 3;

function pinnedPose(index: number, count: number, out: Pose, lift = 0, rise = 0) {
  const slot = cardSlot(index, count);
  onBoard(slot.x, slot.y + rise, CARD_Z + lift, slot.roll, out.position, out.quaternion);
  out.scale = 1;
}

const forward = new Vector3();
const up = new Vector3();
const visibleHeight = (camera: PerspectiveCamera) => 2 * HAND.distance * Math.tan((camera.fov * Math.PI) / 360);

/** The held card: square to the camera, `HAND.share` of the canvas wide, a little above centre. */
function heldPose(camera: PerspectiveCamera, aspect: number, out: Pose) {
  const height = visibleHeight(camera);
  forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  out.position.copy(camera.position).addScaledVector(forward, HAND.distance).addScaledVector(up, height * HAND.lift);
  out.quaternion.copy(camera.quaternion);
  out.scale = Math.min((HAND.share * height * aspect) / C.width, (0.6 * height) / C.height);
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
  /** Where the board's cards, the held card and the trail's file are on screen, for tests and tooling. */
  onAnchors: (anchors: string) => void;
};

const projected = new Vector3();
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
}: {
  trail: RefObject<Group | null>;
  cards: number[];
  held: number | null;
  boardKey: string;
  palette: Palette;
  pinned: Map<number, CanvasTexture>;
  sharp: { card: number; texture: CanvasTexture } | null;
  handlers: BoardHandlers;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const groups = useRef(new Map<number, Group>());
  const pins = useRef(new Map<number, Group>());
  const casts = useRef(new Map<number, Group>());
  const anims = useRef(new Map<number, Anim>());
  const current = useRef(new Map<number, Pose>());
  const casting = useRef(new Map<number, boolean>());
  const shownBoard = useRef<string | null>(null);
  const arrivals = useRef(0);
  const published = useRef("");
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
        const perMetre = (camera.view?.enabled ? camera.view.fullHeight : state.size.height) / visibleHeight(camera);
        const offset = HAND.cast / (perMetre * cur.scale);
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
    if (moving) state.invalidate();
    else {
      const anchors = anchorsOf(shown, held, groups.current, trail.current, camera);
      if (anchors !== published.current) {
        published.current = anchors;
        handlers.onAnchors(anchors);
      }
    }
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
 * The faces of the cards on show, drawn at 512 x 384 one after another (each card appears as its face is ready) and
 * kept only while their board is up; a face of the old palette stays until its new one is drawn. A face that fails
 * to draw is thrown to the hero's error boundary.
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
    (async () => {
      for (const sheet of wanted) {
        if (latest.current.get(sheet.id)?.palette === palette) continue;
        const texture = textureOf(await drawSheet(sheet, palette, faces, { scale: 2, weight: 1.6, title: TITLE.desk }));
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
    drawSheet(sheet, palette, faces, { scale: 4, weight: 1, title: TITLE.held })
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

/** The trail's file tilts back from upright this far, standing on the floor between the legs against the rear leg. */
const LEAN = (12 * Math.PI) / 180;
const rearZ = (y: number) => EASEL.rear.foot[2] + (EASEL.rear.head[2] - EASEL.rear.foot[2]) * (y / EASEL.rear.head[1]);

/**
 * Where the Snowed-In Case's file stands: its foot on the floor, its top edge against the rear leg's front face, its
 * cover square to the camera. Placed from `EASEL`, so it follows the easel's frame.
 */
const EASEL_FILE = {
  at: [0, 0, rearZ(TRAIL_FILE.depth * Math.cos(LEAN)) + EASEL.leg.foot / 2 + TRAIL_FILE.depth * Math.sin(LEAN) + 0.006] as [number, number, number],
  turn: Math.PI / 2 - LEAN,
};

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

function Scene({
  desk,
  season,
  board,
  palette,
  handlers,
  onReady,
}: {
  desk: Desk;
  season: DeskSeason;
  board: BoardState;
  palette: Palette;
  handlers: BoardHandlers;
  onReady: () => void;
}) {
  const wood = useWood("walnut", "toon", isInk(palette));
  const faces = useMemo(() => readFaces(), []);
  const invalidate = useThree((state) => state.invalidate);
  const group = desk.piles[board.group];
  const cards = useMemo(() => (group ? boardCards(board) : [0]), [board, group]);
  const sheets = useMemo(() => (group ? cards.map((card) => group.sheets[card]) : []), [group, cards]);
  const pinned = usePinned(sheets, palette, faces);
  const heldSheet = group && board.held !== null ? group.sheets[board.held] : null;
  const sharp = useSharp(heldSheet, palette, faces);
  const christmas = useChristmasArt(palette, desk.name, season === "christmas");
  const cover = useTrailCover(desk.trail, palette, faces);
  const plate = usePlate(desk.name, palette, faces);
  const file = useRef<Group>(null);
  const blank = useMemo(() => (group ? null : blankFace(palette, faces)), [group, palette, faces]);
  useEffect(() => () => blank?.dispose(), [blank]);
  const byCard = useMemo(() => {
    const map = new Map<number, CanvasTexture>();
    if (!group && blank) map.set(0, blank);
    cards.forEach((card, i) => {
      const texture = pinned.get(sheets[i].id)?.texture;
      if (texture) map.set(card, texture);
    });
    return map;
  }, [cards, sheets, pinned, group, blank]);
  const done = Boolean(wood) && cards.every((card) => byCard.has(card)) && (season === null || christmas !== null) && (!desk.trail || cover !== null) && plate !== null;

  useEffect(() => {
    if (!done) return;
    invalidate();
    const frame = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(frame);
  }, [done, invalidate, onReady]);

  if (!wood) return null;
  return (
    <>
      <KeyLight />
      <Room palette={palette} wall={-0.75} />
      <Easel palette={palette} wood={wood} plate={plate ?? undefined} />
      {christmas && <EaselChristmas palette={palette} art={christmas} />}
      {desk.trail && (
        <group
          position={EASEL_FILE.at}
          rotation={[EASEL_FILE.turn, 0, 0]}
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
        cards={cards}
        held={board.held}
        boardKey={`${board.group}:${board.page}`}
        palette={palette}
        pinned={byCard}
        sharp={sharp && board.held !== null ? { card: board.held, texture: sharp } : null}
        handlers={handlers}
      />
    </>
  );
}

/** The phone Desk's WebGL scene: T217's drawing board on its easel, with one group's cards pinned to it. */
export default function BoardCanvas({
  desk,
  season,
  board,
  clear,
  onReady,
  onFailed,
  casebook,
  ready,
  ...handlers
}: BoardHandlers & {
  /** Whether the hero shows the canvas yet: the book's pages are laid on it only once it does. */
  ready: boolean;
  /** On `/casebook`: the book is held open in front of the camera, one page in frame (T249). */
  casebook: boolean;
  desk: Desk;
  season: DeskSeason;
  board: BoardState;
  /** Pixels at the canvas's foot kept clear for the hero's controls. */
  clear: number;
  onReady: () => void;
  onFailed: () => void;
}) {
  const palette = usePalette();
  if (!palette) return null;
  return (
    <Canvas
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
      <FrontalRig shot={EASEL_SHOT} duration={0} clear={clear}>
        <Scene desk={desk} season={season} board={board} palette={palette} handlers={handlers} onReady={onReady} />
        {casebook && <HeldCasebook palette={palette} view="easel" shown={ready} />}
      </FrontalRig>
    </Canvas>
  );
}
