"use client";

import { useEffect, useMemo } from "react";
import { BackSide, type BufferGeometry, CatmullRomCurve3, CylinderGeometry, SphereGeometry, TubeGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Palette } from "./palette";
import { turnedRamp } from "./props";
import { copyOf } from "./shapes";
import { useZoom } from "./zoom";

type At = [number, number, number];

/** The cord's radius in metres: 1.4 mm, too thin to carry a hull without the line outweighing the red. */
export const CORD = 0.0014;

/** A straight length of cord of radius `r` from `a` to `b`. */
function run(a: At, b: At, r: number) {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const length = Math.hypot(dx, dy, dz);
  return new CylinderGeometry(r, r, length, 8, 1)
    .translate(0, length / 2, 0)
    .rotateX(Math.PI / 2)
    .rotateX(-Math.asin(dy / length))
    .rotateY(Math.atan2(dx, dz))
    .translate(...a);
}

/** A smooth length of cord of radius `r` through `points`, closed for a loop. */
function bend(points: At[], closed: boolean, segments: number, r: number) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, "centripetal");
  return new TubeGeometry(curve, segments, r, 6, closed).toNonIndexed();
}

/**
 * A bow's two loops and two tails in bow space: the knot at the origin on the surface (y up), the loops along +x and
 * -x, raised from the surface towards the viewer so they read as loops from above and from the front, and the tails
 * lying flat, splayed forward of the knot. `lift` keeps the cord's centre line clear of the surface; `r` is its radius.
 */
function bowGeometry(size: number, lift: number, r: number) {
  const loop = (side: 1 | -1) =>
    bend(
      (
        [
          [0, 0, 0],
          [0.28, 0.42, 0.12],
          [0.72, 0.62, 0.2],
          [1, 0.42, 0.16],
          [0.86, 0.12, 0],
          [0.4, 0.03, -0.04],
        ] as At[]
      ).map(([u, v, w]) => [side * u * size, v * size + lift, w * size]),
      true,
      40,
      r,
    );
  const tail = (side: 1 | -1) =>
    bend(
      (
        [
          [0, 0.3, 0],
          [0.12, 0.12, 0.22],
          [0.24, 0.05, 0.55],
          [0.42, 0, 0.92],
        ] as At[]
      ).map(([u, v, w]) => [side * u * size, v * size * 0.12 + lift, w * size]),
      false,
      16,
      r,
    );
  const knot = new SphereGeometry(r * 2.6, 10, 8).scale(1.3, 1, 1.1).translate(0, lift * 2, 0).toNonIndexed();
  return [loop(1), loop(-1), tail(1), tail(-1), knot];
}

/** The cord round a box `w x h x d`, as one merged geometry of cord radius `r` laid on a centre line `lift` off it. */
function tieGeometry({ w, h, d, x, z, bow, once }: { w: number; h: number; d: number; x: number; z: number; bow: number; once: boolean }, r: number, lift: number) {
  const top = h + lift;
  const out = lift * 0.9;
  const runs = [
    run([x, top, -d / 2 - out], [x, top, d / 2 + out], r),
    run([x, 0, -d / 2 - out], [x, top, -d / 2 - out], r),
    run([x, 0, d / 2 + out], [x, top, d / 2 + out], r),
    ...(once
      ? []
      : [
          run([-w / 2 - out, top, z], [w / 2 + out, top, z], r),
          run([-w / 2 - out, 0, z], [-w / 2 - out, top, z], r),
          run([w / 2 + out, 0, z], [w / 2 + out, top, z], r),
        ]),
  ].map((part) => part.toNonIndexed());
  const bowParts = bowGeometry(0.03 * bow, lift, r).map((part) => part.translate(x, top, z));
  const parts: BufferGeometry[] = [...runs, ...bowParts];
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

type Tie = Parameters<typeof tieGeometry>[0];

/** `tieGeometry`, built once per shape, radius and lift: the Desk ties several parcels alike. */
const tieOf = (shape: Tie, r: number, lift: number) =>
  copyOf(`tie:${shape.w},${shape.h},${shape.d},${shape.x},${shape.z},${shape.bow},${shape.once},${r},${lift}`, () => tieGeometry(shape, r, lift));

/**
 * Red cord tied round a box `w x h x d` standing on y = 0, across the top and down the sides, with a bow at (`x`, `z`)
 * on the top. `once` ties it one way only, front to back, as a document wallet is tied. One merged mesh, one draw call.
 * `radius` thickens the cord; `edge` gives it an ink edge that many pixels wide (a back-faced copy grown by it), so a
 * cord seen small reads as cord, as the case file page draws it, and not as a red stroke.
 */
export function Tied({
  palette,
  w,
  h,
  d,
  x = 0,
  z = 0,
  bow = 1,
  once = false,
  radius = CORD,
  edge,
}: {
  palette: Palette;
  w: number;
  h: number;
  d: number;
  x?: number;
  z?: number;
  bow?: number;
  once?: boolean;
  radius?: number;
  edge?: number;
}) {
  const zoom = useZoom();
  const shape = useMemo(() => ({ w, h, d, x, z, bow, once }), [w, h, d, x, z, bow, once]);
  const lift = radius;
  const geometry = useMemo(() => tieOf(shape, radius, lift), [shape, radius, lift]);
  /** Positions only, as every hull is: it is drawn unlit, and normals would compile it a program of its own. */
  const outline = useMemo(() => {
    if (!edge) return null;
    const grown = tieOf(shape, radius + edge / zoom, lift);
    grown.deleteAttribute("normal");
    grown.deleteAttribute("uv");
    return grown;
  }, [shape, radius, lift, edge, zoom]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => outline?.dispose(), [outline]);
  return (
    <>
      <mesh geometry={geometry} castShadow={false}>
        <meshToonMaterial color={palette.red} gradientMap={turnedRamp()} />
      </mesh>
      {outline && (
        <mesh geometry={outline}>
          <meshBasicMaterial color={palette.line} side={BackSide} />
        </mesh>
      )}
    </>
  );
}
