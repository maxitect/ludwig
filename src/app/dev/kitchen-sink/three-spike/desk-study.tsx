"use client";

import { useEffect, useMemo, useState } from "react";
import type { CanvasTexture } from "three";
import { DESK, MidCenturyDesk, PLANES } from "@/components/three/desk-model";
import { FrontalCanvas, type Shot } from "@/components/three/frontal";
import type { Palette } from "@/components/three/palette";
import { Bishop, Book, Pawn, paperRamp, Pencil, Scaled } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { KeyLight, Room, useWood } from "@/components/three/room";
import { Block } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import type { Species, Treatment } from "@/components/three/wood";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { FIXTURES } from "./preview-fixtures";
import { drawSheet } from "./sheet-art";

/** Metres per world unit of T214's props (a 2.4-unit sheet is a 297 mm A4 sheet). */
const PROP_UNIT = 0.297 / 2.4;
export const SHEET = { width: 0.297, depth: 0.223, thickness: 0.0009 } as const;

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
        <Book palette={palette} cover={palette.red} position={[0, 0, 0]} />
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
        <Choice label="wood" options={["auto", "walnut", "birch"] as const} value={species} onChange={setSpecies} />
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
