"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { CanvasTexture, Texture } from "three";
import type { Palette } from "@/components/three/palette";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { DESK, MidCenturyDesk, PLANES } from "./desk-model";
import { FrontalCanvas, type Shot } from "./frontal";
import { paperRamp } from "./preview-compare";
import { FIXTURES } from "./preview-fixtures";
import { Bishop, Book, Pawn, Pencil } from "./props";
import { textureOf } from "./rasterise";
import { useZoom, Zoom } from "./scene-kit";
import { drawSheet } from "./sheet-art";
import { endGrain, loadWood, type Species, type Treatment, woodMaterials } from "./wood";

/** Metres per world unit of T214's props (a 2.4-unit sheet is a 297 mm A4 sheet). */
const PROP_UNIT = 0.297 / 2.4;
export const SHEET = { width: 0.297, depth: 0.223, thickness: 0.0009 } as const;

/** The room's cast is the `--cast` colour at part strength: at full strength the desk's shadow is a navy slab that outweighs the desk. Still hard-edged. */
const FLOOR_CAST = 0.45;
const SKIRTING = 0.075;

/** The plain room: floor and wall in the house palette, a skirting board, and shadow catchers in `--cast`. */
export function Room({ palette, wall = -0.62 }: { palette: Palette; wall?: number }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, wall + 6]}>
        <planeGeometry args={[16, 12]} />
        <meshBasicMaterial color={palette.mat} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0005, wall + 6]} receiveShadow>
        <planeGeometry args={[16, 12]} />
        <shadowMaterial color={palette.cast} opacity={palette.castOpacity * FLOOR_CAST} />
      </mesh>
      <mesh position={[0, 3, wall]}>
        <planeGeometry args={[16, 6]} />
        <meshBasicMaterial color={palette.room} />
      </mesh>
      <mesh position={[0, 3, wall + 0.0005]} receiveShadow>
        <planeGeometry args={[16, 6]} />
        <shadowMaterial color={palette.cast} opacity={palette.castOpacity * FLOOR_CAST} />
      </mesh>
      <Block size={[16, SKIRTING, 0.014]} colour={palette.room} line={palette.edge} receive={false} position={[0, SKIRTING / 2, wall + 0.007]} />
      <mesh position={[0, SKIRTING / 2, wall + 0.0145]} receiveShadow>
        <planeGeometry args={[16, SKIRTING]} />
        <shadowMaterial color={palette.cast} opacity={palette.castOpacity * FLOOR_CAST} />
      </mesh>
    </group>
  );
}

/** The key light: high and straight in front, so the desk's planes read top, front, side and its shadow falls behind it. */
export function KeyLight({ soft }: { soft: boolean }) {
  return (
    <>
      <directionalLight
        position={[0, 2.5, 1.3]}
        intensity={soft ? 2.1 : 2.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-1.1}
        shadow-camera-right={1.1}
        shadow-camera-top={1.1}
        shadow-camera-bottom={-1.1}
        shadow-camera-near={0.5}
        shadow-camera-far={6}
        shadow-bias={-0.0002}
        shadow-normalBias={0.002}
      />
      <ambientLight intensity={soft ? 1.15 : 0.95} />
    </>
  );
}

/** Scales a T214 prop (built in its own units) into metres, keeping its 2 px hull. */
function Scaled({ by, position, rotation, children }: { by: number; position: [number, number, number]; rotation?: [number, number, number]; children: ReactNode }) {
  const zoom = useZoom();
  return (
    <Zoom value={zoom * by}>
      <group position={position} rotation={rotation} scale={by}>
        {children}
      </group>
    </Zoom>
  );
}

/** A squared-up pile of sheets with their previews: Wes Anderson desks are knolled, so only a hair of jitter. */
export function Pile({ palette, textures, at, count = 5 }: { palette: Palette; textures: CanvasTexture[]; at: readonly [number, number, number]; count?: number }) {
  return (
    <group position={at as [number, number, number]}>
      {Array.from({ length: count }, (_, i) => {
        const seed = i + 1;
        const top = i === count - 1;
        return (
          <group
            key={i}
            position={[Math.sin(seed * 78.2) * 0.003, (i + 0.5) * SHEET.thickness, Math.sin(seed * 37.7) * 0.002]}
            rotation={[0, Math.sin(seed * 12.9) * 0.012, 0]}
          >
            <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} receive />
            {top && textures[0] && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHEET.thickness / 2 + 0.0002, 0]} receiveShadow>
                <planeGeometry args={[SHEET.width, SHEET.depth]} />
                <meshToonMaterial map={textures[0]} gradientMap={paperRamp()} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** T214's props on the top at real sizes, squared to the desk's edges. */
function Dressing({ palette, textures }: { palette: Palette; textures: CanvasTexture[] }) {
  const y = PLANES.topY;
  return (
    <>
      <Pile palette={palette} textures={textures.slice(0, 1)} at={[-0.06, y, 0.07]} />
      <Pile palette={palette} textures={textures.slice(2, 3)} at={[0.27, y, -0.12]} count={3} />
      <Scaled by={PROP_UNIT * 0.95} position={[0.0, y, 0.215]}>
        <Pencil palette={palette} position={[0, 0, 0]} />
      </Scaled>
      <Scaled by={PROP_UNIT * 1.45} position={[-0.43, y, 0.04]}>
        <Book palette={palette} position={[0, 0, 0]} />
      </Scaled>
      <Scaled by={PROP_UNIT * 0.6} position={[0.42, y, 0.13]}>
        <Pawn palette={palette} position={[0, 0, 0]} />
      </Scaled>
      <Scaled by={PROP_UNIT * 0.6} position={[0.52, y, 0.13]}>
        <Bishop palette={palette} position={[0, 0, 0]} facing={0} />
      </Scaled>
    </>
  );
}

/** Loads a species, builds its end grain and the two materials for a treatment, and sets the GPU's best anisotropy. */
export function useWood(species: Species, treatment: Treatment) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const [maps, setMaps] = useState<{ species: Species; long: Texture; end: Texture } | null>(null);
  useEffect(() => {
    let live = true;
    loadWood(species).then((long) => {
      if (!live) return;
      long.anisotropy = gl.capabilities.getMaxAnisotropy();
      const end = endGrain(long);
      setMaps({ species, long, end });
    });
    return () => {
      live = false;
    };
  }, [species, gl]);
  useEffect(() => () => maps?.end.dispose(), [maps]);
  const materials = useMemo(() => (maps ? woodMaterials(maps.long, maps.end, treatment) : null), [maps, treatment]);
  useEffect(() => {
    invalidate();
    return () => materials?.forEach((material) => material.dispose());
  }, [materials, invalidate]);
  return materials;
}

export type DeskSettings = {
  species: Species;
  treatment: Treatment;
  open: readonly [1 | -1, number] | null;
  props: boolean;
};

function Scene({ palette, settings, textures }: { palette: Palette; settings: DeskSettings; textures: CanvasTexture[] }) {
  const wood = useWood(settings.species, settings.treatment);
  return (
    <>
      <KeyLight soft={settings.treatment === "soft"} />
      <Room palette={palette} />
      {wood && <MidCenturyDesk palette={palette} wood={wood} open={settings.open} />}
      {settings.props && <Dressing palette={palette} textures={textures} />}
    </>
  );
}

const HALF = DESK.top.width / 2;
/** Framing boxes: the whole desk to the floor, and the pedestal fronts for the lowered drawer view. */
export const BOXES = {
  desk: { min: [-HALF, 0, -DESK.top.depth / 2], max: [HALF, DESK.height + 0.02, DESK.top.depth / 2 + 0.03] },
  drawers: { min: [-HALF, PLANES.pedestalBottom - 0.03, PLANES.front], max: [HALF, DESK.height, PLANES.front + 0.05] },
} as const;

export const PITCHES = [25, 40, 55] as const;
export const LENSES = [85, 50, 35] as const;
const DRAWER_PITCH = 8;

type View = "desk" | "drawers";

export function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (next: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1 text-xs" role="group" aria-label={label}>
      <span className="font-display font-bold uppercase">{label}</span>
      {options.map((option) => (
        <button
          key={String(option)}
          type="button"
          data-choice={`${label}:${option}`}
          aria-pressed={option === value}
          className="border-2 border-border px-1.5 py-0.5 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

/**
 * The desk study: the modelled desk in a plain room under a frontal camera that only pitches. Choose pitch, lens,
 * wood, treatment, a slid-out drawer and the lowered drawer view; "Stage" fills the viewport for exact-size stills.
 */
export function DeskStudy() {
  const palette = usePalette();
  const reduce = useReduceMotion();
  const [pitch, setPitch] = useState<number>(40);
  const [lens, setLens] = useState<number>(50);
  const [view, setView] = useState<View>("desk");
  const [species, setSpecies] = useState<Species | "auto">("auto");
  const [treatment, setTreatment] = useState<Treatment>("toon");
  const [drawer, setDrawer] = useState<"closed" | "open">("closed");
  const [props, setProps] = useState<"on" | "off">("on");
  const [stage, setStage] = useState(false);
  const [textures, setTextures] = useState<CanvasTexture[]>([]);
  const ink = palette ? palette.room.getHSL({ h: 0, s: 0, l: 0 }).l < 0.5 : false;

  useEffect(() => {
    if (!palette) return;
    let live = true;
    (async () => {
      const made: CanvasTexture[] = [];
      for (const fixture of FIXTURES.slice(0, 3)) made.push(textureOf((await drawSheet(fixture, palette, 2)).canvas));
      if (live) setTextures(made);
    })();
    return () => {
      live = false;
    };
  }, [palette]);
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);

  const shot = useMemo<Shot>(
    () =>
      view === "drawers"
        ? { pitch: DRAWER_PITCH, lens, box: BOXES.drawers, margin: 0.9 }
        : { pitch, lens, box: BOXES.desk, margin: 0.86 },
    [view, pitch, lens],
  );
  const settings = useMemo<DeskSettings>(
    () => ({
      species: species === "auto" ? (ink ? "birch" : "walnut") : species,
      treatment,
      open: drawer === "open" ? [-1, 0] : null,
      props: props === "on",
    }),
    [species, ink, treatment, drawer, props],
  );

  return (
    <div className="flex flex-col gap-2" data-dev="desk-study">
      <div data-controls className={stage ? "fixed left-2 top-2 z-[61] flex max-w-[calc(100vw-1rem)] flex-wrap gap-2 bg-card p-1" : "flex flex-wrap gap-x-4 gap-y-2"}>
        <Choice label="pitch" options={PITCHES} value={pitch as (typeof PITCHES)[number]} onChange={setPitch} />
        <Choice label="lens" options={LENSES} value={lens as (typeof LENSES)[number]} onChange={setLens} />
        <Choice label="view" options={["desk", "drawers"] as const} value={view} onChange={setView} />
        <Choice label="wood" options={["auto", "walnut", "birch", "pine"] as const} value={species} onChange={setSpecies} />
        <Choice label="treatment" options={["toon", "soft", "flat"] as const} value={treatment} onChange={setTreatment} />
        <Choice label="drawer" options={["closed", "open"] as const} value={drawer} onChange={setDrawer} />
        <Choice label="props" options={["on", "off"] as const} value={props} onChange={setProps} />
        <button type="button" className="border-2 border-border px-1.5 py-0.5 text-xs" onClick={() => setStage((s) => !s)}>
          {stage ? "Exit stage" : "Stage"}
        </button>
      </div>
      <div
        data-desk-stage={stage}
        data-species={settings.species}
        className={stage ? "fixed inset-0 z-[60] bg-card" : "relative aspect-[16/10] w-full overflow-hidden border-2 border-border"}
        style={stage ? undefined : { maxWidth: "calc(100vw - 2rem)" }}
      >
        {palette && (
          <FrontalCanvas shot={shot} duration={reduce ? 0 : 700} label="A mid-century writing desk, seen head-on">
            <Scene palette={palette} settings={settings} textures={textures} />
          </FrontalCanvas>
        )}
      </div>
    </div>
  );
}
