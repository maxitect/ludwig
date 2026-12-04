"use client";

import { useEffect, useMemo } from "react";
import { type BufferGeometry, CatmullRomCurve3, CylinderGeometry, SphereGeometry, TubeGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Palette } from "./palette";
import { turnedRamp } from "./props";

type At = [number, number, number];

/** The cord's radius in metres: 1.4 mm, too thin to carry a hull without the line outweighing the red. */
export const CORD = 0.0014;

/** A straight length of cord from `a` to `b`. */
function run(a: At, b: At) {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const length = Math.hypot(dx, dy, dz);
  return new CylinderGeometry(CORD, CORD, length, 8, 1)
    .translate(0, length / 2, 0)
    .rotateX(Math.PI / 2)
    .rotateX(-Math.asin(dy / length))
    .rotateY(Math.atan2(dx, dz))
    .translate(...a);
}

/** A smooth length of cord through `points`, closed for a loop. */
function bend(points: At[], closed: boolean, segments: number) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, "centripetal");
  return new TubeGeometry(curve, segments, CORD, 6, closed).toNonIndexed();
}

/**
 * A bow's two loops and two tails in bow space: the knot at the origin on the surface (y up), the loops along +x and
 * -x, raised from the surface towards the viewer so they read as loops from above and from the front, and the tails
 * lying flat, splayed forward of the knot.
 */
function bowGeometry(size: number) {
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
      ).map(([u, v, w]) => [side * u * size, v * size + CORD, w * size]),
      true,
      40,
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
      ).map(([u, v, w]) => [side * u * size, v * size * 0.12 + CORD, w * size]),
      false,
      16,
    );
  const knot = new SphereGeometry(CORD * 2.6, 10, 8).scale(1.3, 1, 1.1).translate(0, CORD * 2, 0).toNonIndexed();
  return [loop(1), loop(-1), tail(1), tail(-1), knot];
}

/**
 * Red cord tied round a box `w x h x d` standing on y = 0, across the top and down the sides, with a bow at (`x`, `z`)
 * on the top. `once` ties it one way only, front to back, as a document wallet is tied. One merged mesh, one draw call.
 */
export function Tied({ palette, w, h, d, x = 0, z = 0, bow = 1, once = false }: { palette: Palette; w: number; h: number; d: number; x?: number; z?: number; bow?: number; once?: boolean }) {
  const geometry = useMemo(() => {
    const lift = h + CORD;
    const out = CORD * 0.9;
    const runs = [
      run([x, lift, -d / 2 - out], [x, lift, d / 2 + out]),
      run([x, 0, -d / 2 - out], [x, lift, -d / 2 - out]),
      run([x, 0, d / 2 + out], [x, lift, d / 2 + out]),
      ...(once
        ? []
        : [
            run([-w / 2 - out, lift, z], [w / 2 + out, lift, z]),
            run([-w / 2 - out, 0, z], [-w / 2 - out, lift, z]),
            run([w / 2 + out, 0, z], [w / 2 + out, lift, z]),
          ]),
    ].map((part) => part.toNonIndexed());
    const bowParts = bowGeometry(0.03 * bow).map((part) => part.translate(x, lift, z));
    const parts: BufferGeometry[] = [...runs, ...bowParts];
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    return merged;
  }, [w, h, d, x, z, bow, once]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow={false}>
      <meshToonMaterial color={palette.red} gradientMap={turnedRamp()} />
    </mesh>
  );
}
