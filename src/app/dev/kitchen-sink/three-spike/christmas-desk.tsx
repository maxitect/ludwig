"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { type CanvasTexture, type Group, Quaternion, RepeatWrapping, Vector3 } from "three";
import { CalendarPad, Casebook, Nameplate, NAMEPLATE, OutTray, PileTab, TAB } from "@/components/desk/desk-scene/desk-props";
import { SHEET } from "@/components/desk/desk-scene/model";
import { drawLabel, drawNameplate, drawPlain, type Faces, readFaces } from "@/components/desk/desk-scene/sheet-art";
import { DESK, MidCenturyDesk, PLANES } from "@/components/three/desk-model";
import { CARD_Z, cardSlot, EASEL, EASEL_SHOT, Easel, onBoard, Pin } from "@/components/three/easel";
import { FrontalCanvas, type Shot } from "@/components/three/frontal";
import { isInk, type Palette } from "@/components/three/palette";
import { Bishop, paperRamp, Pawn, Pencil, Scaled } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import { Choice } from "./desk-study";
import { drawTag, drawTrailCover, drawWrapping, Holly, Parcel, TRAIL_FILE, TRAIL_STATES, TrailFile, type TrailState } from "./christmas-props";
import { FIXTURES } from "./preview-fixtures";
import { drawSheet } from "./sheet-art";

const HALF = DESK.top.width / 2;
const TOP = PLANES.topY;
const PROP_UNIT = 0.297 / 2.4;

/** The Desk's own camera (T215, T227): 40 degrees, 50 mm, 170 mm of wall over the top. */
const DESK_SHOT: Shot = {
  pitch: 40,
  lens: 50,
  box: { min: [-HALF, 0, -DESK.top.depth / 2], max: [HALF, DESK.height + 0.17, DESK.top.depth / 2 + 0.03] },
  margin: 0.86,
};

const COLUMN = SHEET.width / 2 + 0.022;
const PILES = [
  { label: "CONTINUE", x: -COLUMN, z: -0.14, fixture: 0, count: 6 },
  { label: "TODAY", x: COLUMN, z: -0.14, fixture: 1, count: 3 },
  { label: "THIS WEEK", x: -COLUMN, z: 0.155, fixture: 2, count: 7 },
  { label: "RECOMMENDED", x: COLUMN, z: 0.155, fixture: 3, count: 4 },
] as const;

/**
 * The Desk's dressing as T227 left it, and where it goes while the trail's file is on the desk: the file takes the
 * front right corner, the pencil lies along its foot, and the pawn and bishop stand back between the nameplate and the
 * tray. Out of season and with no trail, the shipped places.
 */
const PLACES = {
  shipped: { pencil: [0.44, TOP, 0.09], pawn: [0.49, TOP, 0.235], bishop: [0.6, TOP, 0.22] },
  trail: { pencil: [0.5, TOP, 0.315], pawn: [0.245, TOP, -0.3], bishop: [0.31, TOP, -0.315] },
} as const;
const FILE_AT: [number, number, number] = [0.525, TOP, 0.155];

type Textures = Map<string, CanvasTexture>;

/** Publishes the last frame's triangle and draw-call counts, for the write-up's budget. */
function FrameInfo({ onInfo }: { onInfo: (info: string) => void }) {
  const last = useRef("");
  useFrame(({ gl }) => {
    window.setTimeout(() => {
      const info = `${gl.info.render.triangles},${gl.info.render.calls}`;
      if (info !== last.current) {
        last.current = info;
        onInfo(info);
      }
    });
  });
  return null;
}

/** Publishes where the trail's file is on screen once a frame is drawn, so a test can press it. */
function FileAnchor({ target, onAnchor }: { target: React.RefObject<Group | null>; onAnchor: (at: string) => void }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const point = useMemo(() => new Vector3(), []);
  const last = useRef("");
  useFrame(() => {
    const node = target.current;
    if (!node) return;
    node.updateWorldMatrix(true, false);
    node.localToWorld(point.set(0, 0.006, 0)).project(camera);
    const at = `${Math.round(((point.x + 1) / 2) * size.width)},${Math.round(((1 - point.y) / 2) * size.height)}`;
    if (at !== last.current) {
      last.current = at;
      onAnchor(at);
    }
  });
  return null;
}

function Piles({ palette, textures }: { palette: Palette; textures: Textures }) {
  return (
    <>
      {PILES.map((pile) => (
        <group key={pile.label}>
          <PileTab palette={palette} label={textures.get(`tab:${pile.label}`)} position={[pile.x - SHEET.width / 2 + TAB.width / 2 + TAB.inset, TOP, pile.z + SHEET.depth / 2]} />
          {Array.from({ length: pile.count }, (_, i) => {
            const seed = i + 1 + pile.fixture * 7;
            const top = i === pile.count - 1;
            return (
              <group
                key={i}
                position={[pile.x + Math.sin(seed * 78.2) * 0.004, TOP + TAB.thickness + (i + 0.5) * SHEET.thickness, pile.z + Math.sin(seed * 37.7) * 0.003]}
                rotation={[0, Math.sin(seed * 12.9) * 0.014, 0]}
              >
                <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} receive />
                {top && textures.get(`sheet:${pile.fixture}`) && (
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness / 2 + 0.0002, 0]} receiveShadow>
                    <planeGeometry args={[SHEET.width, SHEET.depth]} />
                    <meshToonMaterial map={textures.get(`sheet:${pile.fixture}`)} gradientMap={paperRamp()} />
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

type Settings = { trail: TrailState | "none"; season: boolean };

function DeskScene({ palette, textures, settings, onFile, onAnchor, onInfo }: { palette: Palette; textures: Textures; settings: Settings; onFile: () => void; onAnchor: (at: string) => void; onInfo: (info: string) => void }) {
  const wood = useWood("walnut", "toon", isInk(palette));
  const file = useRef<Group>(null);
  const withFile = settings.trail !== "none";
  const at = withFile ? PLACES.trail : PLACES.shipped;
  if (!wood) return null;
  const plate = NAMEPLATE;
  return (
    <>
      <KeyLight />
      <Room palette={palette} />
      <MidCenturyDesk palette={palette} wood={wood} open={null} />
      <Piles palette={palette} textures={textures} />
      <Casebook palette={palette} label={textures.get("casebook")} position={[-0.53, TOP, -0.125]} onPress={() => {}} />
      <CalendarPad palette={palette} page={textures.get("pad")} position={[-0.53, TOP, 0.2]} />
      <OutTray palette={palette} count={9} top={textures.get("tray")} position={[0.53, TOP, -0.115]} />
      <Nameplate palette={palette} wood={wood} face={textures.get("nameplate")} position={[0, TOP, -0.307]} />
      <Scaled by={PROP_UNIT * 0.6} position={[...at.pawn]}>
        <Pawn palette={palette} position={[0, 0, 0]} />
      </Scaled>
      <Scaled by={PROP_UNIT * 0.6} position={[...at.bishop]}>
        <Bishop palette={palette} position={[0, 0, 0]} />
      </Scaled>
      {settings.trail !== "none" && (
        <group
          ref={file}
          position={FILE_AT}
          rotation={[0, -0.05, 0]}
          onClick={(event) => {
            event.stopPropagation();
            if (event.delta <= 6) onFile();
          }}
        >
          <TrailFile
            palette={palette}
            cover={textures.get(`trail:${settings.trail}`)}
            solved={TRAIL_STATES[settings.trail].solved}
            closed={settings.trail === "closed"}
            position={[0, 0, 0]}
          />
        </group>
      )}
      <Scaled by={PROP_UNIT * 0.95} position={[...at.pencil]} rotation={withFile ? [0, 0.04, 0] : undefined}>
        <Pencil palette={palette} position={[0, 0, 0]} />
      </Scaled>
      {settings.season && (
        <>
          <Holly palette={palette} position={[-plate.width / 2 - 0.115, TOP, -0.29]} size={2} />
          <Parcel palette={palette} wrapping={textures.get("wrapping")} size={[0.26, 0.11, 0.19]} tag={textures.get("tag")} position={[-0.02, 0, 0.12]} rotation={[0, 0.06, 0]} knot={[0.05, 0.02]} />
          <Parcel palette={palette} wrapping={textures.get("wrapping")} size={[0.15, 0.08, 0.12]} position={[0.03, 0.11, 0.12]} rotation={[0, -0.28, 0]} knot={[-0.02, 0]} />
        </>
      )}
      {withFile && <FileAnchor target={file} onAnchor={onAnchor} />}
      <FrameInfo onInfo={onInfo} />
    </>
  );
}

const { card: C } = EASEL;

/** The board's six cards, pinned, as T218 draws them. */
function BoardCards({ palette, textures }: { palette: Palette; textures: Textures }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const s = cardSlot(i, 6);
        const position = new Vector3();
        const quaternion = new Quaternion();
        onBoard(s.x, s.y, CARD_Z, s.roll, position, quaternion);
        const pin = new Vector3();
        onBoard(s.x + C.width / 2 - 0.024, s.y + C.height / 2 - 0.022, CARD_Z + 0.001, 0, pin, new Quaternion());
        const texture = textures.get(`sheet:${i % 4}`);
        return (
          <group key={i}>
            <group position={position} quaternion={quaternion}>
              <Block size={[C.width, C.height, 0.0012]} colour={palette.sheet} line={palette.line} receive />
              {texture && (
                <mesh position={[0, 0, 0.0007]} receiveShadow>
                  <planeGeometry args={[C.width, C.height]} />
                  <meshToonMaterial map={texture} gradientMap={paperRamp()} />
                </mesh>
              )}
            </group>
            <group position={pin} quaternion={quaternion}>
              <Pin palette={palette} />
            </group>
          </group>
        );
      })}
    </>
  );
}

/** The trail's file stood on the floor between the easel's front legs, leaning back on the cross rail, cover out. */
const EASEL_FILE = { at: [0, 0, 0.11] as [number, number, number], lean: 1.37 };

function EaselScene({ palette, textures, settings, onFile, onAnchor, onInfo }: { palette: Palette; textures: Textures; settings: Settings; onFile: () => void; onAnchor: (at: string) => void; onInfo: (info: string) => void }) {
  const wood = useWood("walnut", "toon", isInk(palette));
  const file = useRef<Group>(null);
  if (!wood) return null;
  const withFile = settings.trail !== "none";
  const corner = new Vector3();
  const turn = new Quaternion();
  onBoard(EASEL.board.width / 2 - 0.07, EASEL.board.height / 2 - 0.05, CARD_Z + 0.004, 0, corner, turn);
  return (
    <>
      <KeyLight />
      <Room palette={palette} wall={-0.75} />
      <Easel palette={palette} wood={wood} />
      <BoardCards palette={palette} textures={textures} />
      {settings.trail !== "none" && (
        <group
          ref={file}
          position={EASEL_FILE.at}
          rotation={[EASEL_FILE.lean, 0, 0]}
          onClick={(event) => {
            event.stopPropagation();
            if (event.delta <= 6) onFile();
          }}
        >
          <group position={[0, 0, -TRAIL_FILE.depth / 2]}>
            <TrailFile
              palette={palette}
              cover={textures.get(`trail:${settings.trail}`)}
              solved={TRAIL_STATES[settings.trail].solved}
              closed={settings.trail === "closed"}
              position={[0, 0, 0]}
            />
          </group>
        </group>
      )}
      {settings.season && (
        <>
          <group position={corner} quaternion={turn}>
            <group rotation={[Math.PI / 2, 0, 0]}>
              <Holly palette={palette} position={[0, 0, 0]} rotation={[0, 0.9, 0]} size={1.5} />
            </group>
          </group>
          <Parcel palette={palette} wrapping={textures.get("wrapping")} size={[0.22, 0.12, 0.16]} tag={textures.get("tag")} position={[-0.26, 0, 0.22]} rotation={[0, 0.22, 0]} knot={[0.04, 0.02]} />
          <Parcel palette={palette} wrapping={textures.get("wrapping")} size={[0.14, 0.09, 0.12]} position={[-0.25, 0.12, 0.22]} rotation={[0, -0.15, 0]} knot={[-0.02, 0]} />
        </>
      )}
      {withFile && <FileAnchor target={file} onAnchor={onAnchor} />}
      <FrameInfo onInfo={onInfo} />
    </>
  );
}

async function drawAll(palette: Palette, faces: Faces) {
  const made: Textures = new Map();
  for (let i = 0; i < 4; i++) made.set(`sheet:${i}`, textureOf((await drawSheet(FIXTURES[i], palette, 2)).canvas));
  for (const pile of PILES) {
    made.set(`tab:${pile.label}`, textureOf(drawLabel(palette, faces, { width: 736, height: 122, lines: [{ text: pile.label, size: 84, y: 66 }] })));
  }
  made.set("casebook", textureOf(drawLabel(palette, faces, { width: 520, height: 190, lines: [{ text: "CASEBOOK", size: 78, y: 100 }] })));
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
  made.set("tray", textureOf(drawPlain(palette, faces, "Solved 9")));
  made.set("nameplate", textureOf(await drawNameplate(palette, faces, "John Taylor", NAMEPLATE.plate)));
  for (const state of Object.keys(TRAIL_STATES) as TrailState[]) made.set(`trail:${state}`, textureOf(await drawTrailCover(palette, faces, state)));
  made.set("tag", textureOf(await drawTag(palette, faces)));
  const wrapping = textureOf(await drawWrapping(palette, faces));
  wrapping.wrapS = wrapping.wrapT = RepeatWrapping;
  made.set("wrapping", wrapping);
  return made;
}

/**
 * T233's prototype: the Snowed-In Case's file on the Desk and at the easel's foot, in each of its states, and the
 * Christmas dressing on or off. Pressing the file opens `/snowed-in`. "Stage" fills the viewport for exact-size stills.
 */
export function ChristmasDesk() {
  const palette = usePalette();
  const router = useRouter();
  const [view, setView] = useState<"desk" | "easel">("desk");
  const [trail, setTrail] = useState<Settings["trail"]>("part");
  const [season, setSeason] = useState<"on" | "off">("on");
  const [stage, setStage] = useState(false);
  const [textures, setTextures] = useState<Textures | null>(null);
  const [anchor, setAnchor] = useState("");
  const [info, setInfo] = useState("");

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

  const settings = useMemo<Settings>(() => ({ trail, season: season === "on" }), [trail, season]);
  const onFile = () => router.push("/snowed-in");
  const Scene = view === "desk" ? DeskScene : EaselScene;

  return (
    <div className="flex flex-col gap-2" data-dev="christmas-desk">
      <div data-controls className={stage ? "fixed left-2 top-2 z-[61] flex max-w-[calc(100vw-1rem)] flex-wrap gap-2 bg-card p-1" : "flex flex-wrap gap-x-4 gap-y-2"}>
        <Choice label="view" options={["desk", "easel"] as const} value={view} onChange={setView} />
        <Choice label="trail" options={["none", "teaser", "open", "part", "closed"] as const} value={trail} onChange={setTrail} />
        <Choice label="season" options={["on", "off"] as const} value={season} onChange={setSeason} />
        <button type="button" className="border-2 border-border px-1.5 py-0.5 text-xs" onClick={() => setStage((s) => !s)}>
          {stage ? "Exit stage" : "Stage"}
        </button>
        <a href="/snowed-in" className="text-xs underline">
          The Snowed-In Case
        </a>
      </div>
      <div
        data-christmas-stage={stage}
        data-ready={Boolean(textures)}
        data-file-anchor={anchor}
        data-frame-info={info}
        className={stage ? "fixed inset-0 z-[60] bg-card" : view === "desk" ? "relative aspect-[16/10] w-full overflow-hidden border-2 border-border" : "relative h-[720px] w-full max-w-[420px] overflow-hidden border-2 border-border"}
      >
        {palette && textures && (
          <FrontalCanvas shot={view === "desk" ? DESK_SHOT : EASEL_SHOT} duration={0} label="The Desk at Christmas, with the Snowed-In Case's file">
            <Scene palette={palette} textures={textures} settings={settings} onFile={onFile} onAnchor={setAnchor} onInfo={setInfo} />
          </FrontalCanvas>
        )}
      </div>
    </div>
  );
}
