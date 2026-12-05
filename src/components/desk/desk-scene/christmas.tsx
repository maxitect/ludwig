"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BackSide,
  BufferAttribute,
  type BufferGeometry,
  type CanvasTexture,
  ExtrudeGeometry,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CARD_Z, EASEL, onBoard } from "@/components/three/easel";
import { CHEST } from "@/components/three/plan-chest";
import type { Palette } from "@/components/three/palette";
import { hullGeometry, Inked, OUTLINE_PX, paperRamp, useDisposeAll } from "@/components/three/props";
import { textureOf } from "@/components/three/rasterise";
import { Tied } from "@/components/three/tied";
import { useZoom } from "@/components/three/zoom";
import { drawTag, drawWrapping, readFaces } from "./sheet-art";

type At = [number, number, number];

/** The wrapping and the tag, drawn only in season; null until both are drawn, and always null out of season. */
export function useChristmasArt(palette: Palette | null, name: string, on: boolean) {
  const [art, setArt] = useState<{ palette: Palette; wrapping: CanvasTexture; tag: CanvasTexture } | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  if (failure) throw failure;
  useEffect(() => {
    if (!on || !palette) return;
    let live = true;
    const faces = readFaces();
    Promise.all([drawWrapping(palette, faces), drawTag(palette, faces, name)]).then(([page, label]) => {
      const wrapping = textureOf(page);
      wrapping.wrapS = wrapping.wrapT = RepeatWrapping;
      const tag = textureOf(label);
      if (live) setArt({ palette, wrapping, tag });
      else [wrapping, tag].forEach((texture) => texture.dispose());
    }).catch((error: Error) => {
      if (live) setFailure(error);
    });
    return () => {
      live = false;
    };
  }, [palette, name, on]);
  useEffect(
    () => () => {
      art?.wrapping.dispose();
      art?.tag.dispose();
    },
    [art],
  );
  return on && art && art.palette === palette ? art : null;
}

export type ChristmasArt = NonNullable<ReturnType<typeof useChristmasArt>>;

/**
 * A holly leaf, `length` long along +x from its stalk at the origin: an elliptical blade whose edge runs in concave
 * scallops between four spines a side, each spine pushed out past the blade.
 */
function hollyLeaf(length: number) {
  const half = length * 0.25;
  const spines = 4;
  const blade = (t: number) => Math.sin(Math.PI * t) * half;
  const ts = Array.from({ length: spines }, (_, i) => 0.14 + (i * 0.74) / (spines - 1));
  const upper: [number, number][] = [[0, 0], ...ts.map((t): [number, number] => [length * t, blade(t) * 1.18]), [length, 0]];
  const lower = upper.map(([x, y]): [number, number] => [x, -y]).reverse();
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (const [edge, sign] of [[upper, 1], [lower, -1]] as const) {
    for (let i = 1; i < edge.length; i++) {
      const mx = (edge[i - 1][0] + edge[i][0]) / 2;
      shape.quadraticCurveTo(mx, sign * blade(mx / length) * 0.62, edge[i][0], edge[i][1]);
    }
  }
  return new ExtrudeGeometry(shape, { depth: 0.0009, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2);
}

/** A leaf's midrib: a paper-shade hairline from the stalk most of the way to the tip, on the leaf's top face. */
function midrib(length: number) {
  return new PlaneGeometry(length * 0.82, length * 0.035).rotateX(-Math.PI / 2).translate(length * 0.46, 0.0011, 0);
}

/** One leaf of a sprig: its direction on the surface (`turn`, radians from +x towards -z), tip lift and twist. */
type Leaf = { small?: boolean; turn: number; lift: number; twist: number; cast?: boolean };

/**
 * A sprig of holly: three leaves fanned from one node, each lifted at the tip and turned on its midrib so the light
 * finds a different band on each, in ink with a paper-shade edge and midrib (an engraving's leaf, not a painted
 * green), and three berries in the one red at the node, apart enough to read as three.
 */
function Holly({ palette, leaves, size, position, rotation }: { palette: Palette; leaves: Leaf[]; size: number; position: At; rotation?: At }) {
  const parts = useMemo(
    () => ({
      leaf: hollyLeaf(0.05 * size),
      small: hollyLeaf(0.04 * size),
      leafRib: midrib(0.05 * size),
      smallRib: midrib(0.04 * size),
      berry: new SphereGeometry(0.0042 * size, 14, 10),
    }),
    [size],
  );
  useDisposeAll(parts);
  const berries: At[] = [
    [0.0052, 0.0052, -0.0025],
    [-0.0052, 0.0052, 0],
    [0, 0.0056, 0.0072],
  ];
  return (
    <group position={position} rotation={rotation}>
      {leaves.map((leaf, index) => (
        <group key={index} rotation={[0, leaf.turn, 0]} position={[0, 0.001 + index * 0.0006, 0]}>
          <group rotation={[leaf.twist, 0, leaf.lift]}>
            <Inked geometry={leaf.small ? parts.small : parts.leaf} colour={palette.line} line={palette.sheetShade} outline="edges" receive={false} cast={leaf.cast ?? true} />
            <mesh geometry={leaf.small ? parts.smallRib : parts.leafRib}>
              <meshBasicMaterial color={palette.sheetShade} />
            </mesh>
          </group>
        </group>
      ))}
      {berries.map(([x, y, z], index) => (
        <Inked key={index} geometry={parts.berry} colour={palette.red} line={palette.line} outline="hull" receive={false} position={[x * size, y * size, z * size]} />
      ))}
    </group>
  );
}

/** The wrapping's page is this many metres square on a parcel, so a grid cell is about 12 mm. */
const TILE = 0.3;

/** Box-projected UVs from position, `TILE` metres to a page, so a wrapped box's cells are square on every face. */
function boxUV(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx >= nz ? [z, y] : [x, y];
    uv.set([u / TILE + 0.5, v / TILE + 0.5], i * 2);
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  return geometry;
}

/**
 * A parcel wrapped in a crossword page, hulled, tied with red cord and a bow at `knot` on its top, standing on y = 0;
 * a tag, if it has one, tucked under the cord on its front face.
 */
function Parcel({ palette, size, art, tag = false, position, rotation, knot = [0, 0] }: { palette: Palette; size: At; art: ChristmasArt; tag?: boolean; position: At; rotation?: At; knot?: [number, number] }) {
  const [w, h, d] = size;
  const box = useMemo(() => ({ box: boxUV(new RoundedBoxGeometry(w, h, d, 2, 0.003)) }), [w, h, d]);
  useDisposeAll(box);
  const thickness = OUTLINE_PX / useZoom();
  const hull = useMemo(() => hullGeometry(box.box, thickness, -h / 2), [box, thickness, h]);
  useEffect(() => () => hull.dispose(), [hull]);
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, h / 2, 0]}>
        <mesh geometry={box.box} castShadow receiveShadow>
          <meshToonMaterial color={palette.sheet} map={art.wrapping} gradientMap={paperRamp()} />
        </mesh>
        <mesh geometry={hull}>
          <meshBasicMaterial color={palette.line} side={BackSide} />
        </mesh>
      </group>
      <Tied palette={palette} w={w} h={h} d={d} x={knot[0]} z={knot[1]} bow={1.4} />
      {tag && (
        <mesh rotation={[0, 0, -0.22]} position={[knot[0] + 0.027, h * 0.58, d / 2 + 0.0025]}>
          <planeGeometry args={[0.05, 0.03]} />
          <meshToonMaterial map={art.tag} gradientMap={paperRamp()} />
        </mesh>
      )}
    </group>
  );
}

/** How far a box `w` x `d` turned by `turn` about y reaches from its centre along x and along z. */
function reach(w: number, d: number, turn: number) {
  const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  return [(w * cos + d * sin) / 2, (w * sin + d * cos) / 2];
}

/** The upper parcel's turn on the lower, and how far it keeps inside the lower's top edges. */
const STACK = { turn: -0.2, inset: 0.01 };

/**
 * The two parcels: the larger tagged, with its bow forward and to the left, and the smaller set on it askew, pushed to
 * the back right corner but kept inside the larger's top, clear of the bow.
 */
function Parcels({ palette, art, lower, upper, position }: { palette: Palette; art: ChristmasArt; lower: At; upper: At; position: At }) {
  const [x, z] = reach(upper[0], upper[2], STACK.turn);
  return (
    <group position={position}>
      <Parcel palette={palette} art={art} size={lower} tag position={[0, 0, 0]} rotation={[0, 0.06, 0]} knot={[-lower[0] * 0.3, lower[2] * 0.25]} />
      <Parcel
        palette={palette}
        art={art}
        size={upper}
        position={[lower[0] / 2 - x - STACK.inset, lower[1], -(lower[2] / 2 - z - STACK.inset)]}
        rotation={[0, STACK.turn, 0]}
        knot={[-upper[0] * 0.1, upper[2] * 0.05]}
      />
    </group>
  );
}

/**
 * The Desk's Christmas: a sprig of holly on the top in the strip between the back piles and the wall, left of the
 * nameplate, its leaves fanned along the strip so none reaches a pile; and two parcels on the floor in the kneehole.
 */
export function DeskChristmas({ palette, art, nameplate, plateWidth, top }: { palette: Palette; art: ChristmasArt; nameplate: At; plateWidth: number; top: number }) {
  const leaves: Leaf[] = [
    { turn: 0.25, lift: 0.14, twist: 0.22 },
    { turn: 2.7, lift: 0.1, twist: -0.2 },
    { small: true, turn: 3.7, lift: 0.16, twist: 0.3 },
  ];
  return (
    <>
      <Holly palette={palette} leaves={leaves} size={2.2} position={[nameplate[0] - plateWidth / 2 - 0.125, top, nameplate[2] + 0.012]} />
      <Parcels palette={palette} art={art} lower={[0.26, 0.11, 0.19]} upper={[0.15, 0.07, 0.12]} position={[0, 0, 0.1]} />
    </>
  );
}

const corner = new Vector3();
const facing = new Quaternion();

/**
 * The easel's lower parcel, and where the pair stands: its right side 100 mm off the chest's left end, so on a phone
 * the looks at the chest leave the pair wholly out of frame (no sliver at the edge) while the easel's shot keeps it
 * whole; its front 20 mm behind the chest's.
 */
const EASEL_PARCELS = (() => {
  const lower: At = [0.19, 0.12, 0.16];
  const [x, z] = reach(lower[0], lower[2], 0.06);
  return { lower, at: [-(CHEST.width / 2 + CHEST.overhang) - 0.1 - x, 0, CHEST.front - 0.02 - z] as At };
})();

/**
 * The easel's Christmas: the sprig pinned at the board's top right corner, two leaves laid along the frame (left along
 * the top, down the side) and the small one out past the corner, so none reaches a card; and the parcels on the floor
 * beside the plan chest, on its left (the Casebook takes its right), outside its footprint and clear of the drawers'
 * travel, behind the left leg's foot, framed above the controls. The small leaf
 * casts no shadow: past the board's edge it would fall alone on the wall beside the name board, a smudge cut off from
 * the board's own shadow, which the name board hides.
 */
export function EaselChristmas({ palette, art }: { palette: Palette; art: ChristmasArt }) {
  const { board } = EASEL;
  onBoard(board.width / 2 - board.border / 2, board.height / 2 - board.border / 2, CARD_Z + 0.002, 0, corner, facing);
  const leaves: Leaf[] = [
    { turn: Math.PI + 0.06, lift: 0.08, twist: 0.25 },
    { turn: -Math.PI / 2 - 0.06, lift: 0.08, twist: -0.2 },
    { small: true, turn: Math.PI / 4, lift: 0.14, twist: 0.3, cast: false },
  ];
  return (
    <>
      <group position={corner} quaternion={facing}>
        <Holly palette={palette} leaves={leaves} size={2} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} />
      </group>
      <Parcels palette={palette} art={art} lower={EASEL_PARCELS.lower} upper={[0.13, 0.08, 0.1]} position={EASEL_PARCELS.at} />
    </>
  );
}
