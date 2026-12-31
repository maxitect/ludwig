"use client";

import { useThree } from "@react-three/fiber";
import { use, useEffect, useMemo } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  type Material,
  MeshBasicMaterial,
  MeshToonMaterial,
  type Texture,
} from "three";
import { isInk, type Palette } from "@/components/three/palette";
import { hullGeometry, paperRamp, turnedRamp } from "@/components/three/props";
import { shadeOf } from "@/components/three/room";
import { toonGradient } from "@/components/three/solid";
import { endGrain, loadWood, woodMaterials } from "@/components/three/wood";
import { RoomShell } from "../scenes/room-shell";
import type { Box } from "../schema";
import { type Finish, mergeFinish, mergeWalnut, type Piece, type Span } from "./build";
import { frostPattern, loadMap, type RugDesign, rugPattern } from "./maps";

/**
 * The key light, straight in front of the room and high. With no sideways lean the shadow map's rows run along the
 * room's width, so the shadows of shelves and bands, which run that way too, have straight edges, not steps.
 */
const LIGHT = [0, 6000, 3000] as const;
const FINISHES: readonly Finish[] = [
  "walnut",
  "oak",
  "plaster",
  "brick",
  "soot",
  "linen",
  "wool",
  "rug",
  "ivory",
  "stone",
  "ash",
  "leather",
  "ink",
  "red",
  "glow",
  "wash",
  "fire",
  "flame",
  "snow",
  "fell",
  "drift",
  "sky",
  "frost",
];
/** Finishes drawn without crease lines: the lit and the outside surfaces, and the frost. */
const UNLINED: ReadonlySet<Finish> = new Set(["glow", "wash", "fire", "flame", "snow", "fell", "drift", "sky", "frost"]);
/** The silhouette's width in millimetres: about the house 2 px from the opening view. */
const OUTLINE = 8;
/**
 * Which finishes take the silhouette, by group. Constants, so a re-render (the solver re-renders the rooms on every
 * frame of a camera move) never rebuilds the merged geometry.
 */
const OUTLINED = {
  none: [],
  fixed: ["walnut", "ivory", "linen", "wool", "leather", "glow"],
  changed: ["walnut", "ivory", "linen", "wool", "leather", "stone", "ash", "drift"],
} as const satisfies Record<string, readonly Finish[]>;
const NOTHING: Piece[] = [];
/** The room's cast is a share of the cast colour, as on the Desk. */
const CAST = 0.45;

/** Lines are drawn over the faces they lie on: the faces are pushed back a little in depth, so no edge breaks into dashes. */
function settle<T extends Material>(material: T) {
  material.polygonOffset = true;
  material.polygonOffsetFactor = 1;
  material.polygonOffsetUnits = 1;
  return material;
}

/**
 * Each finish's pieces as one geometry, with its crease lines and, where `outlined`, its inverted-hull silhouette:
 * creases alone lose a rounded ivory shade against an ivory wall.
 */
function useMerged(pieces: Piece[], outlined: readonly Finish[]) {
  const merged = useMemo(
    () =>
      FINISHES.flatMap((finish) => {
        const own = pieces.filter((piece) => piece.finish === finish);
        if (!own.length) return [];
        const geometry = finish === "walnut" ? mergeWalnut(own) : mergeFinish(own, finish);
        const hull = outlined.includes(finish) ? hullGeometry(geometry, OUTLINE) : null;
        const edges = UNLINED.has(finish) ? null : new EdgesGeometry(geometry, 25);
        return [{ finish, geometry, edges, hull }];
      }),
    [pieces, outlined],
  );
  useEffect(
    () => () => {
      for (const { geometry, edges, hull } of merged) {
        geometry.dispose();
        edges?.dispose();
        hull?.dispose();
      }
      for (const { geometry } of pieces) geometry.dispose();
    },
    [merged, pieces],
  );
  return merged;
}

/** Sets a texture's anisotropic filtering and has it uploaded again. */
function sharpen(texture: Texture, anisotropy: number) {
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
}

/** Two token colours mixed, `share` of the second. */
const mix = (a: Color, b: Color, share: number) => a.clone().lerp(b, share);

const rugs = new WeakMap<Palette, Map<RugDesign, Texture>>();
/** The one drawn rug map a palette and a design need: both rooms of a puzzle lie on the same one. */
function rugMap(palette: Palette, design: RugDesign) {
  const drawn = rugs.get(palette) ?? new Map<RugDesign, Texture>();
  rugs.set(palette, drawn);
  if (!drawn.has(design)) drawn.set(design, rugPattern(palette, design));
  return drawn.get(design)!;
}

/**
 * The room's finishes. Walnut is the shared colour map under the wood ramp; oak, plaster, brick, soot and the fabrics
 * are CC0 maps tinted to the palette; the rug and the frost are drawn; the rest are toon-shaded tokens. The lamp
 * shades and the fire are lit from within, and the night outside is unlit. Every map is awaited (`use`), so a room is
 * never drawn, or rendered for the static mode, without one.
 */
function useFinishes(palette: Palette, rug: RugDesign) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const long = use(loadWood("walnut"));
  const oak = use(loadMap("oak"));
  const plaster = use(loadMap("plaster"));
  const fabric = use(loadMap("fabric"));
  const brick = use(loadMap("brick"));
  const end = useMemo(() => endGrain(long), [long]);
  const drawn = useMemo(() => ({ rug: rugMap(palette, rug), frost: frostPattern(palette) }), [palette, rug]);
  useEffect(() => {
    const anisotropy = gl.capabilities.getMaxAnisotropy();
    if (long.anisotropy === anisotropy) return;
    for (const texture of [long, oak, plaster, fabric, brick]) sharpen(texture, anisotropy);
    invalidate();
  }, [long, oak, plaster, fabric, brick, gl, invalidate]);
  const materials = useMemo(() => {
    const ink = isInk(palette);
    const toon = (colour: Color, map: Texture | null = null, ramp = toonGradient()) =>
      settle(new MeshToonMaterial({ color: colour, map, gradientMap: ramp }));
    const lit = (colour: Color) => settle(new MeshBasicMaterial({ color: colour }));
    return {
      walnut: woodMaterials(long, end, "toon", ink).map(settle),
      oak: toon(mix(palette.ivory, palette.brick, 0.55), oak, paperRamp()),
      plaster: toon(palette.plaster, plaster, paperRamp()),
      brick: toon(palette.brick, brick),
      soot: toon(mix(palette.brick, palette.line, 0.62), brick),
      linen: toon(palette.ivory, fabric, paperRamp()),
      wool: toon(mix(palette.brick, palette.ivory, 0.5), fabric),
      rug: toon(new Color(1, 1, 1), drawn.rug, paperRamp()),
      ivory: toon(palette.ivory, null, paperRamp()),
      stone: toon(palette.sheetShade),
      ash: toon(palette.sheetShade, null, turnedRamp()),
      leather: toon(mix(palette.brick, palette.line, 0.35)),
      ink: toon(palette.line),
      red: toon(palette.red),
      glow: lit(palette.ivory),
      wash: lit(palette.ivory),
      fire: lit(mix(palette.ivory, palette.brick, 0.45)),
      flame: lit(mix(palette.brick, palette.red, 0.45)),
      snow: lit(mix(palette.sheet, palette.night, 0.1)),
      fell: lit(mix(palette.sheet, palette.night, 0.32)),
      drift: lit(mix(palette.sheet, palette.ivory, 0.5)),
      sky: lit(palette.night),
      frost: settle(new MeshBasicMaterial({ map: drawn.frost, alphaTest: 0.5, side: DoubleSide })),
    } satisfies Record<Finish, Material | Material[]>;
  }, [long, end, oak, plaster, fabric, brick, drawn, palette]);
  useEffect(() => () => Object.values(materials).flat().forEach((material) => material.dispose()), [materials]);
  useEffect(() => () => end.dispose(), [end]);
  useEffect(() => () => Object.values(drawn).forEach((texture) => texture.dispose()), [drawn]);
  return materials;
}

function Pieces({ pieces, materials, palette, outlined = OUTLINED.none, quiet = false }: {
  pieces: Piece[];
  materials: ReturnType<typeof useFinishes>;
  palette: Palette;
  outlined?: readonly Finish[];
  quiet?: boolean;
}) {
  const merged = useMerged(pieces, outlined);
  return merged.map(({ finish, geometry, edges, hull }) => (
    <group key={finish}>
      <mesh geometry={geometry} material={materials[finish]} castShadow={!quiet} />
      {edges && (
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={palette.line} />
        </lineSegments>
      )}
      {hull && (
        <mesh geometry={hull}>
          <meshBasicMaterial color={palette.line} side={BackSide} />
        </mesh>
      )}
    </group>
  ));
}

/** Flat planes over the lit tops and faces, merged, that take the key light's shadow and nothing else. */
function catchers(spans: readonly Span[]) {
  const points: number[] = [];
  for (const [x1, y1, z1, x2, y2, z2] of spans) {
    const quad =
      y1 === y2
        ? [[x1, y1, z1], [x1, y1, z2], [x2, y1, z2], [x2, y1, z1]]
        : [[x1, y1, z1], [x2, y1, z1], [x2, y2, z1], [x1, y2, z1]];
    for (const i of [0, 1, 2, 0, 2, 3]) points.push(...quad[i]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A warm light in a room: a lamp's or a hearth's, where it shines from in scene millimetres. */
export type Glow = { kind: "lamp" | "small-lamp" | "fire"; at: readonly [number, number, number] };
const GLOW = {
  lamp: { intensity: 2.4, distance: 3600 },
  "small-lamp": { intensity: 1.8, distance: 2800 },
  fire: { intensity: 2.2, distance: 2600 },
} as const;

/**
 * The warm light of the lamps and the fire: unshadowed point lights, the same in both rooms (Room 12's embers still
 * glow in the morning), so the render proof sees only the changes.
 */
function Glows({ glows, palette, strength }: { glows: readonly Glow[]; palette: Palette; strength: number }) {
  const warm = mix(palette.ivory, palette.brick, 0.3);
  const fire = mix(palette.brick, palette.red, 0.3).lerp(palette.ivory, 0.35);
  return glows.map(({ kind, at }, i) => (
    <pointLight
      key={i}
      position={[...at]}
      color={kind === "fire" ? fire : warm}
      intensity={GLOW[kind].intensity * strength}
      distance={GLOW[kind].distance}
      decay={1}
    />
  ));
}

/** On Ink the room is the room at night: the key and the ambient fall and the lamps and the fire carry it. */
const LIGHTING = {
  paper: { key: 1.9, ambient: 0.95, glows: 1 },
  ink: { key: 1.1, ambient: 0.55, glows: 1.6 },
} as const;

/** A room's kit pieces, placed in scene millimetres. Every list is a constant to its caller: a new one rebuilds its meshes. */
export type Furnishing = {
  /** What casts no shadow: the shell, the trim along the walls and the night outside. */
  quiet: Piece[];
  /** What is the same in both versions of the room, and what is changed. */
  fixed: Piece[];
  changed: Piece[];
  /** What is too fine to cast a shadow, of both kinds: twigs and leaves. */
  fine?: Piece[];
  /** Planes that take the key light's shadow on the floor, the walls and the furniture's lit tops and faces. */
  catchers: readonly Span[];
  glows: readonly Glow[];
  rug?: RugDesign;
  /** Draws what is changed with the same outlines as what is not, so that one of several alike is not picked out by its line. */
  alike?: boolean;
};

/**
 * A room drawn from the kit. The furniture is merged into one mesh per finish, so a room costs a handful of draw calls.
 * `furnished` is what the key light's shadow has to cover: the less of the room, the finer the shadow's texels.
 */
export function KitRoom({ bounds, furnished, furnishing, palette }: { bounds: Box; furnished: Box; furnishing: Furnishing; palette: Palette }) {
  const materials = useFinishes(palette, furnishing.rug ?? "panel");
  const { quiet, fixed, changed, glows } = furnishing;
  const caught = useMemo(() => catchers(furnishing.catchers), [furnishing.catchers]);
  useEffect(() => () => caught.dispose(), [caught]);
  const shade = shadeOf(palette);
  const lighting = LIGHTING[isInk(palette) ? "ink" : "paper"];
  return (
    <RoomShell
      bounds={bounds}
      palette={palette}
      light={LIGHT}
      castVolume={furnished}
      surfaces={false}
      keyLight={lighting.key}
      ambient={lighting.ambient}
    >
      <Glows glows={glows} palette={palette} strength={lighting.glows} />
      <Pieces pieces={quiet} materials={materials} palette={palette} quiet />
      <Pieces pieces={fixed} materials={materials} palette={palette} outlined={OUTLINED.fixed} />
      <Pieces pieces={changed} materials={materials} palette={palette} outlined={furnishing.alike ? OUTLINED.fixed : OUTLINED.changed} />
      <Pieces pieces={furnishing.fine ?? NOTHING} materials={materials} palette={palette} quiet />
      <mesh geometry={caught} receiveShadow>
        <shadowMaterial color={shade.colour} opacity={shade.opacity * CAST} side={DoubleSide} />
      </mesh>
    </RoomShell>
  );
}
