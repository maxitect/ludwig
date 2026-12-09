"use client";

import { useThree } from "@react-three/fiber";
import { use, useEffect, useMemo } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  EdgesGeometry,
  type Material,
  type Texture,
  MeshToonMaterial,
} from "three";
import { isInk, type Palette } from "@/components/three/palette";
import { hullGeometry, paperRamp, turnedRamp } from "@/components/three/props";
import { shadeOf } from "@/components/three/room";
import { toonGradient } from "@/components/three/solid";
import { endGrain, loadWood, woodMaterials } from "@/components/three/wood";
import { RoomShell } from "../room-shell";
import { type Finish, mergeFinish, mergeWalnut, type Piece, type Span } from "./build";
import { CATCHERS, changedPieces, corners, fixedPieces, joints, quietPieces } from "./model";
import { scene } from "./scene";

/** What the key light's shadow has to cover: the furnished back half of the room, up to the datum band. */
const FURNISHED = { min: { x: -2700, y: 0, z: -2400 }, max: { x: 2700, y: 2100, z: 600 } };
/**
 * The key light, straight in front of the room and high. With no sideways lean the shadow map's rows run along the
 * room's width, so the shadows of shelves and bands, which run that way too, have straight edges, not steps.
 */
const LIGHT = [0, 6000, 3000] as const;
const FINISHES: readonly Finish[] = ["walnut", "ivory", "stone", "ash", "ink", "red"];
/** The silhouette's width in millimetres: about the house 2 px from the opening view. */
const OUTLINE = 8;
/**
 * Which finishes take the silhouette, by group. Constants, so a re-render (the solver re-renders the rooms on every
 * frame of a camera move) never rebuilds the merged geometry.
 */
const OUTLINED = {
  none: [],
  fixed: ["walnut", "ivory"],
  changed: ["walnut", "ivory", "stone", "ash"],
  rug: ["ivory"],
} as const satisfies Record<string, readonly Finish[]>;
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
 * creases alone lose a rounded ivory shade against an ivory wall. The masonry, the ink and the red inlays keep creases only.
 */
function useMerged(pieces: Piece[], outlined: readonly Finish[]) {
  const merged = useMemo(
    () =>
      FINISHES.flatMap((finish) => {
        const own = pieces.filter((piece) => piece.finish === finish);
        if (!own.length) return [];
        const geometry = finish === "walnut" ? mergeWalnut(own) : mergeFinish(own);
        const hull = outlined.includes(finish) ? hullGeometry(geometry, OUTLINE) : null;
        return [{ finish, geometry, edges: new EdgesGeometry(geometry, 25), hull }];
      }),
    [pieces, outlined],
  );
  useEffect(
    () => () => {
      for (const { geometry, edges, hull } of merged) {
        geometry.dispose();
        edges.dispose();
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

/**
 * The room's finishes: walnut from the shared colour map under the wood ramp, and the rest toon-shaded in the brand
 * tokens. The walnut map is awaited (`use`), so a room is never drawn, or rendered for the static mode, without it.
 */
function useFinishes(palette: Palette) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const long = use(loadWood("walnut"));
  const end = useMemo(() => endGrain(long), [long]);
  useEffect(() => {
    const anisotropy = gl.capabilities.getMaxAnisotropy();
    if (long.anisotropy === anisotropy) return;
    sharpen(long, anisotropy);
    invalidate();
  }, [long, gl, invalidate]);
  const materials = useMemo(() => {
    const toon = (colour: Palette["mat"], ramp = toonGradient()) => settle(new MeshToonMaterial({ color: colour, gradientMap: ramp }));
    return {
      walnut: woodMaterials(long, end, "toon", isInk(palette)).map(settle),
      ivory: toon(palette.sheet, paperRamp()),
      stone: toon(palette.sheetShade),
      ash: toon(palette.sheetShade, turnedRamp()),
      ink: toon(palette.line),
      red: toon(palette.red),
    } satisfies Record<Finish, Material | Material[]>;
  }, [long, end, palette]);
  useEffect(() => () => Object.values(materials).flat().forEach((material) => material.dispose()), [materials]);
  useEffect(() => () => end.dispose(), [end]);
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
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
      {hull && (
        <mesh geometry={hull}>
          <meshBasicMaterial color={palette.line} side={BackSide} />
        </mesh>
      )}
    </group>
  ));
}

const lines = (points: number[]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  return geometry;
};

const bricks = joints();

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
  const geometry = lines(points);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Room 12 in scene millimetres, as the night porter saw it at ten or as it was found in the morning. The furniture is
 * merged into one mesh per finish, so the room costs a handful of draw calls; each change is placed from `scene.ts`.
 */
export function Room({ altered, palette }: { altered: boolean; palette: Palette }) {
  const materials = useFinishes(palette);
  const fixed = useMemo(() => fixedPieces(), []);
  const quiet = useMemo(() => quietPieces(), []);
  const { rug, changed } = useMemo(() => {
    const { rug, ...others } = changedPieces(altered);
    return { rug, changed: Object.values(others).flat() };
  }, [altered]);
  const extra = useMemo(
    () => ({
      beds: lines(bricks.beds),
      heads: lines(bricks.heads),
      corners: lines(corners()),
      catchers: catchers(CATCHERS),
    }),
    [],
  );
  useEffect(() => () => Object.values(extra).forEach((geometry) => geometry.dispose()), [extra]);
  const shade = shadeOf(palette);
  return (
    <RoomShell bounds={scene.bounds} palette={palette} light={LIGHT} castVolume={FURNISHED}>
      <mesh position={[0, 2700, 600]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5400, 6000]} />
        <meshBasicMaterial color={palette.room} side={DoubleSide} />
      </mesh>
      <Pieces pieces={quiet} materials={materials} palette={palette} quiet />
      <Pieces pieces={fixed} materials={materials} palette={palette} outlined={OUTLINED.fixed} />
      <Pieces pieces={changed} materials={materials} palette={palette} outlined={OUTLINED.changed} />
      <Pieces pieces={rug} materials={materials} palette={palette} outlined={OUTLINED.rug} />
      <lineSegments geometry={extra.beds}>
        <lineBasicMaterial color={palette.line} transparent opacity={0.55} />
      </lineSegments>
      <lineSegments geometry={extra.heads}>
        <lineBasicMaterial color={palette.line} transparent opacity={0.22} />
      </lineSegments>
      <lineSegments geometry={extra.corners}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
      <mesh geometry={extra.catchers} receiveShadow>
        <shadowMaterial color={shade.colour} opacity={shade.opacity * CAST} side={DoubleSide} />
      </mesh>
    </RoomShell>
  );
}
