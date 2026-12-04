"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { BasicShadowMap, type CanvasTexture, type Material } from "three";
import { CaseFileDialog, caseFileOf, caseKey, DrawerList, findKey } from "@/components/desk/desk-scene/drawer-list";
import { type DeskPlace, DRAWER_OF, drawersReducer, initialDrawers, PLACE_NAMES } from "@/components/desk/desk-scene/model";
import { drawFolder, drawLabel, drawNameplate, drawNote, drawTrailCover, type Faces, readFaces } from "@/components/desk/desk-scene/sheet-art";
import { EASEL } from "@/components/three/easel";
import { fovOf, FrontalRig, type Shot } from "@/components/three/frontal";
import { isInk, type Palette } from "@/components/three/palette";
import { textureOf } from "@/components/three/rasterise";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { usePalette } from "@/components/three/use-palette";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Preview as OddOneOut } from "@/puzzles/odd-one-out/preview";
import { payloadSchema as oddOneOutPayload } from "@/puzzles/odd-one-out/schema";
import { cn } from "@/utils/cn";
import { Choice } from "./desk-study";
import { BoardBack, FloorFile, FloorPad, PLACES, Portfolio } from "./easel-directions";
import { SPIKE_DRAWERS } from "./easel-drawers-fixture";
import { easelFrame, easelShot, FrameCards, StudioEasel } from "./easel-frame";
import { chestShot, PlanChest } from "./plan-chest";
import { FIXTURES, type Fixture } from "./preview-fixtures";
import { drawSheet } from "./sheet-art";

const DIRECTIONS = ["none", "chest", "portfolio", "back"] as const;
type Direction = (typeof DIRECTIONS)[number];

/** The chest needs 180 mm more under the ledge; `none` is the easel as T231 shipped it, the budget's reference. */
const RAISE: Record<Direction, number> = { none: 0, chest: 0.18, portfolio: 0, back: 0 };
const WIDE: Record<Direction, number> = { none: 0.46, chest: 0.46, portfolio: 0.5, back: 0.46 };
/** The band at the hero's foot (T231): 4rem of controls the framing keeps clear of. */
const BAND = 64;
const GROUPS = ["Continue", "Today", "This week", "Recommended"] as const;
const NUMERALS: Record<DeskPlace, string> = {
  "left-top": "1",
  "left-middle": "2",
  "left-bottom": "3",
  "right-top": "4",
  "right-middle": "5",
  "right-bottom": "6",
  "under-pad": "",
};

const LOCKED = SPIKE_DRAWERS.filter((drawer) => drawer.locked).map((drawer) => drawer.place);

const ODDS: Fixture = {
  key: "odd-one-out",
  title: "Odds and Ends",
  preview: () => (
    <OddOneOut
      payload={oddOneOutPayload.parse({
        promptText: "Which is the odd one out?",
        items: ["Kingdom", "Pawnshop", "Rookery", "Lighthouse", "Bishopric"].map((label, i) => ({ position: i + 1, label })),
      })}
    />
  ),
};

type Textures = Map<string, CanvasTexture>;

async function drawAll(palette: Palette, faces: Faces) {
  const made: Textures = new Map();
  for (let i = 0; i < 4; i++) made.set(`sheet:${i}`, textureOf((await drawSheet(FIXTURES[i], palette, 2)).canvas));
  made.set("plate", textureOf(await drawNameplate(palette, faces, "John Taylor", EASEL.name.plate)));
  made.set(
    "pad",
    textureOf(
      drawLabel(palette, faces, {
        width: 256,
        height: 300,
        band: { height: 64, text: "STREAK" },
        lines: [
          { text: "12", size: 150, y: 178 },
          { text: "DAYS", size: 34, y: 268 },
        ],
      }),
    ),
  );
  made.set("trail", textureOf(await drawTrailCover(palette, faces, { released: 3, solved: 2, line: "2 of 7 solved" })));
  for (const place of PLACES) {
    made.set(`label:${place}`, textureOf(drawLabel(palette, faces, { width: 248, height: 88, lines: [{ text: NUMERALS[place], size: 64, y: 48 }] })));
    made.set(`tab:${place}`, textureOf(drawLabel(palette, faces, { width: 208, height: 80, lines: [{ text: NUMERALS[place], size: 58, y: 44 }] })));
    made.set(`pocket:${place}`, textureOf(drawLabel(palette, faces, { width: 512, height: 128, lines: [{ text: PLACE_NAMES[place].replace(/ drawer$/, "").toUpperCase(), size: 52, y: 66 }] })));
  }
  let number = 0;
  for (const drawer of SPIKE_DRAWERS) {
    if (drawer.locked) continue;
    for (const caseFile of drawer.caseFiles) {
      number += 1;
      made.set(caseKey(caseFile.slug), textureOf(await drawFolder(palette, faces, { title: caseFile.title, number, closed: caseFile.closed })));
    }
    for (const sheet of drawer.sheets) {
      const key = findKey(sheet.id);
      if (drawer.place === "under-pad") {
        made.set(key, textureOf(await drawNote(palette, faces, sheet)));
      } else {
        made.set(key, textureOf((await drawSheet(ODDS, palette, 2)).canvas));
        made.set(`held:${key}`, textureOf((await drawSheet(ODDS, palette, 4)).canvas));
      }
    }
  }
  return made;
}

/** Publishes the last frame's triangle and draw-call counts, for the write-up's budget. */
function FrameInfo({ onInfo }: { onInfo: (info: string) => void }) {
  const last = useRef("");
  useFrame(({ gl }) => {
    const info = `${gl.info.render.triangles},${gl.info.render.calls}`;
    if (info === last.current) return;
    last.current = info;
    window.setTimeout(() => onInfo(info));
  });
  return null;
}

function byPlace(textures: Textures, prefix: string) {
  const map: Textures = new Map();
  for (const place of PLACES) {
    const texture = textures.get(`${prefix}:${place}`);
    if (texture) map.set(place, texture);
  }
  return map;
}

type SceneProps = {
  direction: Direction;
  palette: Palette;
  wood: [Material, Material];
  textures: Textures;
  trail: boolean;
  state: ReturnType<typeof drawersReducer>;
  held: string | null;
  handlers: Parameters<typeof PlanChest>[0]["handlers"];
  onInfo: (info: string) => void;
};

function Scene({ direction, palette, wood, textures, trail, state, held, handlers, onInfo }: SceneProps) {
  const frame = useMemo(() => easelFrame(RAISE[direction]), [direction]);
  const faces = useMemo(() => Array.from({ length: 6 }, (_, i) => textures.get(`sheet:${i % 4}`)), [textures]);
  const tabs = useMemo(() => byPlace(textures, "tab"), [textures]);
  const pockets = useMemo(() => byPlace(textures, "pocket"), [textures]);
  return (
    <>
      <KeyLight />
      <Room palette={palette} wall={-0.75} />
      <StudioEasel frame={frame} palette={palette} wood={wood} plate={textures.get("plate")} />
      {direction === "back" ? (
        <BoardBack frame={frame} palette={palette} labels={pockets} locked={LOCKED} />
      ) : (
        <FrameCards frame={frame} palette={palette} faces={faces} />
      )}
      {direction === "chest" && (
        <PlanChest palette={palette} wood={wood} drawers={SPIKE_DRAWERS} state={state} held={held} textures={textures} trail={trail} handlers={handlers} />
      )}
      {direction !== "chest" && trail && <FloorFile palette={palette} cover={textures.get("trail")} />}
      {(direction === "portfolio" || direction === "back") && <FloorPad palette={palette} page={textures.get("pad")} />}
      {direction === "portfolio" && <Portfolio palette={palette} tabs={tabs} locked={LOCKED} />}
      <FrameInfo onInfo={onInfo} />
    </>
  );
}

function Wooded(props: Omit<SceneProps, "wood">) {
  const wood = useWood("walnut", "toon", isInk(props.palette));
  return wood ? <Scene wood={wood} {...props} /> : null;
}

function Stage({ shot, onMissed, ...props }: Omit<SceneProps, "wood"> & { shot: Shot; onMissed: () => void }) {
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: BasicShadowMap }}
      gl={{ antialias: true }}
      camera={{ fov: fovOf(shot.lens), position: [0, 2, 3], near: 0.05, far: 40 }}
      style={{ position: "absolute", inset: 0 }}
      raycaster={{ params: { Line: { threshold: 0.001 }, Points: { threshold: 0.001 }, Mesh: {}, LOD: {}, Sprite: {} } }}
      onPointerMissed={onMissed}
    >
      <FrontalRig shot={shot} duration={700} clear={BAND}>
        <Wooded {...props} />
      </FrontalRig>
    </Canvas>
  );
}

/**
 * T232's spike: three directions for the desk's drawers at the easel, and the plan chest prototyped. The chest is fed
 * `SPIKE_DRAWERS`, a fixed value of `getDeskDrawers`'s shape. "Stage" fills the viewport under the header, as the hero does.
 */
export function EaselDrawers() {
  const palette = usePalette();
  const [direction, setDirection] = useState<Direction>("chest");
  const [trail, setTrail] = useState<"on" | "off">("on");
  const [stage, setStage] = useState(false);
  const [textures, setTextures] = useState<Textures | null>(null);
  const [anchors, setAnchors] = useState("");
  const [info, setInfo] = useState("");
  const [state, act] = useReducer(drawersReducer, initialDrawers);
  const [held, setHeld] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const links = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    if (!palette) return;
    let live = true;
    drawAll(palette, readFaces()).then((made) => {
      if (live) setTextures(made);
      else made.forEach((texture) => texture.dispose());
    });
    return () => {
      live = false;
    };
  }, [palette]);
  useEffect(() => () => textures?.forEach((texture) => texture.dispose()), [textures]);

  const look = useCallback(() => {
    setHeld(null);
    act({ type: "look", view: "drawers" });
  }, []);
  const press = useCallback((place: DeskPlace, locked: boolean) => {
    setHeld(null);
    act({ type: "press", place, locked });
  }, []);
  const read = useCallback((slug: string) => act({ type: "read", slug }), []);
  const take = useCallback((key: string) => setHeld(key), []);
  const open = useCallback((key: string) => links.current.get(key)?.click(), []);
  const back = useCallback(() => {
    if (held) setHeld(null);
    else act({ type: "back" });
  }, [held]);
  const register = useCallback((key: string, node: HTMLElement | null) => {
    if (node) links.current.set(key, node);
    else links.current.delete(key);
  }, []);
  const handlers = useMemo(() => ({ onLook: look, onPress: press, onRead: read, onTake: take, onOpen: open, onAnchors: setAnchors }), [look, press, read, take, open]);

  const place = state.tried ?? state.open;
  const shown = place ? SPIKE_DRAWERS.find((drawer) => drawer.place === place) : undefined;
  const heldSheet = held
    ? SPIKE_DRAWERS.flatMap((drawer) => (drawer.locked ? [] : drawer.sheets)).find((sheet) => findKey(sheet.id) === held)
    : undefined;
  const caption = heldSheet
    ? `${heldSheet.title}, ${heldSheet.typeName}. Press it to open it.`
    : shown
      ? shown.locked
        ? `Locked. ${shown.message}`
        : shown.caseFiles.length + shown.sheets.length === 0
          ? "Nothing here."
          : "Press what is inside to take it out."
      : null;
  const status = heldSheet
    ? `Holding ${heldSheet.title}.`
    : shown
      ? `${PLACE_NAMES[shown.place]}: ${caption}`
      : state.view === "drawers"
        ? "Looking at the plan chest's drawers."
        : "The cards are on the board.";
  const shot = useMemo(() => {
    const frame = easelFrame(RAISE[direction]);
    return chestShot(state, easelShot(frame, WIDE[direction]), frame.ledgeY + 0.12);
  }, [state, direction]);
  const live = Boolean(palette && textures);
  const atChest = direction === "chest" && (state.view === "drawers" || state.open !== null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !state.reading) back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, state.reading]);

  return (
    <div className="flex flex-col gap-2" data-dev="easel-drawers">
      <div className={stage ? "fixed top-[var(--site-header)] right-2 z-[41] flex max-w-[calc(100vw-1rem)] flex-wrap gap-2 bg-card p-1 text-xs" : "flex flex-wrap gap-x-4 gap-y-2"} data-controls>
        <Choice label="direction" options={DIRECTIONS} value={direction} onChange={(next) => { setDirection(next); setHeld(null); act({ type: "look", view: "desk" }); }} />
        <Choice label="trail" options={["on", "off"] as const} value={trail} onChange={setTrail} />
        <button type="button" className="border-2 border-border px-1.5 py-0.5 text-xs" onClick={() => setStage((s) => !s)}>
          {stage ? "Exit stage" : "Stage"}
        </button>
      </div>
      <div
        data-easel-stage={stage}
        data-ready={live}
        data-view={state.view}
        data-open={state.open ?? undefined}
        data-tried={state.tried ?? undefined}
        data-held={held ?? undefined}
        data-anchors={anchors}
        data-frame-info={info}
        className={cn(
          stage ? "fixed inset-x-0 top-[var(--site-header)] bottom-0 z-40" : "relative h-[778px] w-full max-w-[390px] border-2 border-border",
          "overflow-hidden bg-card text-card-foreground",
          focused && "outline-3 -outline-offset-3 outline-ring outline-solid",
        )}
      >
        <div
          className={cn("absolute inset-0 flex flex-col gap-4 overflow-y-auto p-4 pt-14", live && "pointer-events-none opacity-0")}
          onFocus={(event) => {
            setFocused(true);
            const key = [...links.current.entries()].find(([, node]) => node === event.target)?.[0];
            if (key?.startsWith("find:")) setHeld(key);
          }}
          onBlur={() => setFocused(false)}
        >
          {direction === "chest" && (
            <nav aria-labelledby="easel-drawers-title" className="paper-sheet p-3">
              <h3 id="easel-drawers-title" className="font-display text-sm font-bold tracking-[0.04em] uppercase">
                In the drawers
              </h3>
              <DrawerList
                drawers={SPIKE_DRAWERS}
                state={state}
                onPress={press}
                onRead={read}
                register={register}
                onFocusPlace={(focus) => {
                  setHeld(null);
                  if (DRAWER_OF[focus] && state.view !== "drawers") act({ type: "look", view: "drawers" });
                }}
              />
            </nav>
          )}
        </div>
        {palette && textures && (
          <div aria-hidden="true" className="absolute inset-0">
            <Stage
              direction={direction}
              palette={palette}
              textures={textures}
              trail={trail === "on"}
              state={state}
              held={held}
              handlers={handlers}
              onInfo={setInfo}
              shot={shot}
              onMissed={() => setHeld(null)}
            />
          </div>
        )}
        <p
          data-easel-heading
          className={cn(
            "absolute top-3 left-4 font-display text-sm font-bold tracking-[0.04em] uppercase transition-opacity duration-300",
            atChest && "pointer-events-none opacity-0",
          )}
        >
          Your desk
        </p>
        {live && direction === "chest" && caption && (
          <p aria-hidden="true" data-easel-caption className="paper-sheet absolute inset-x-3 bottom-[4.5rem] px-3 py-2 text-sm text-pretty">
            <span className="font-display font-bold tracking-[0.04em] uppercase">{heldSheet ? "In your hand" : shown && PLACE_NAMES[shown.place]}</span>{" "}
            {caption}
          </p>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-16 items-center justify-center gap-2 px-2 *:pointer-events-auto">
          {direction === "chest" && held ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => open(held)}>
                Open
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setHeld(null)}>
                Put back
              </Button>
            </>
          ) : direction === "chest" && (state.view === "drawers" || state.open) ? (
            <Button variant="secondary" size="sm" onClick={() => act({ type: "look", view: "desk" })}>
              Back to the board
            </Button>
          ) : direction === "back" ? (
            <Button variant="secondary" size="sm">
              Turn the board back
            </Button>
          ) : (
            <ToggleGroup type="single" size="sm" aria-label="Groups on the board" value="0" className="max-w-full overflow-x-auto">
              {GROUPS.map((group, g) => (
                <ToggleGroupItem key={group} value={String(g)} className="shrink px-2 text-center leading-tight whitespace-normal">
                  {group}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
      <CaseFileDialog caseFile={caseFileOf(SPIKE_DRAWERS, state.reading)} onClose={() => act({ type: "back" })} />
    </div>
  );
}
