"use client";

import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  EdgesGeometry,
  type Material,
  MeshToonMaterial,
  Shape,
  ShapeGeometry,
  Vector2,
} from "three";
import type { Palette } from "@/components/three/palette";
import { shadeOf } from "@/components/three/room";
import { toonGradient } from "@/components/three/solid";
import { RoomShell } from "../room-shell";
import { type Finish, mergeFinish, mergeWalnut, type Piece, type Span } from "./build";
import { CATCHERS, quietPieces, changedPieces, corners, fixedPieces, joints } from "./model";
import { scene } from "./scene";

/** What the key light's shadow has to cover: the furnished back half of the room, up to the datum band. */
const FURNISHED = { min: { x: -2700, y: 0, z: -2400 }, max: { x: 2700, y: 2100, z: 600 } };
const FINISHES: readonly Finish[] = ["walnut", "ivory", "stone", "ink", "red"];
/** The room's cast is a share of the cast colour, as on the Desk. */
const CAST = 0.45;

/** Lines are drawn over the faces they lie on: the faces are pushed back a little in depth, so no edge breaks into dashes. */
function settle<T extends Material>(material: T) {
  material.polygonOffset = true;
  material.polygonOffsetFactor = 1;
  material.polygonOffsetUnits = 1;
  return material;
}

/** Each finish's pieces as one geometry, with its crease lines. */
function useMerged(pieces: Piece[]) {
  const merged = useMemo(
    () =>
      FINISHES.flatMap((finish) => {
        const own = pieces.filter((piece) => piece.finish === finish);
        if (!own.length) return [];
        const geometry = finish === "walnut" ? mergeWalnut(own) : mergeFinish(own);
        return [{ finish, geometry, edges: new EdgesGeometry(geometry, 25) }];
      }),
    [pieces],
  );
  useEffect(
    () => () => {
      for (const { geometry, edges } of merged) {
        geometry.dispose();
        edges.dispose();
      }
      for (const { geometry } of pieces) geometry.dispose();
    },
    [merged, pieces],
  );
  return merged;
}

/** Greybox: every finish in one grey, so only massing and proportion are judged. */
function useFinishes(palette: Palette) {
  const materials = useMemo(() => {
    const grey = settle(new MeshToonMaterial({ color: palette.sheetShade, gradientMap: toonGradient() }));
    return { walnut: grey, ivory: grey, stone: grey, ink: grey, red: grey } satisfies Record<Finish, Material>;
  }, [palette]);
  useEffect(() => () => materials.walnut.dispose(), [materials]);
  return materials;
}

function Pieces({ pieces, materials, palette, cast = true }: { pieces: Piece[]; materials: ReturnType<typeof useFinishes>; palette: Palette; cast?: boolean }) {
  const merged = useMerged(pieces);
  return merged.map(({ finish, geometry, edges }) => (
    <group key={finish}>
      <mesh geometry={geometry} material={materials[finish]} castShadow={cast} />
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={palette.line} />
      </lineSegments>
    </group>
  ));
}

const lines = (points: number[]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  return geometry;
};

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

/** The floor where the rug's corner lay, drawn as the floor is, over the rug's own top. */
function bareFloor(points: readonly (readonly [number, number])[]) {
  const geometry = new ShapeGeometry(new Shape(points.map(([x, z]) => new Vector2(x, -z))));
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 14, 0);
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
  const changes = useMemo(() => changedPieces(altered), [altered]);
  const changed = useMemo(() => Object.values(changes.pieces).flat(), [changes]);
  const extra = useMemo(
    () => ({
      joints: lines(joints()),
      corners: lines(corners()),
      catchers: catchers(CATCHERS),
      bare: changes.bareFloor ? bareFloor(changes.bareFloor) : null,
    }),
    [changes],
  );
  useEffect(() => () => Object.values(extra).forEach((geometry) => geometry?.dispose()), [extra]);
  const shade = shadeOf(palette);
  return (
    <RoomShell bounds={scene.bounds} palette={palette} castVolume={FURNISHED}>
      <mesh position={[0, 2700, 600]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5400, 6000]} />
        <meshBasicMaterial color={palette.room} side={DoubleSide} />
      </mesh>
      <Pieces pieces={quiet} materials={materials} palette={palette} cast={false} />
      <Pieces pieces={fixed} materials={materials} palette={palette} />
      <Pieces pieces={changed} materials={materials} palette={palette} />
      {extra.bare && (
        <mesh geometry={extra.bare}>
          <meshBasicMaterial color={palette.mat} />
        </mesh>
      )}
      <lineSegments geometry={extra.joints}>
        <lineBasicMaterial color={palette.line} transparent opacity={0.4} />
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
