"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BasicShadowMap, type PerspectiveCamera, Vector3 } from "three";
import { Zoom } from "./zoom";

/** Vertical field of view for a lens on a full-frame (24 mm tall) sensor. */
export const fovOf = (lens: number) => (2 * Math.atan(12 / lens) * 180) / Math.PI;

export type Box = { min: readonly [number, number, number]; max: readonly [number, number, number] };
export type Shot = { pitch: number; lens: number; box: Box; margin: number };

const corners = ({ min, max }: Box) =>
  [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]));

const forward = new Vector3();
const up = new Vector3();
const rel = new Vector3();

/**
 * Frames a box with a camera on the box's own centre line in x (x = 0 for every centred shot), pitched down by `pitch`
 * degrees, with no yaw and no roll: it moves along its own view axis to fit and along its up axis to centre, so only
 * the vertical angle is ever free. Only the easel chest's close-ups use an off-centre box.
 */
export function fit(shot: Shot, aspect: number) {
  const p = (shot.pitch * Math.PI) / 180;
  const tan = Math.tan((fovOf(shot.lens) * Math.PI) / 360);
  forward.set(0, -Math.sin(p), -Math.cos(p));
  up.set(0, Math.cos(p), -Math.sin(p));
  const points = corners(shot.box);
  const { min, max } = shot.box;
  const target = new Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  let distance = 3;
  const position = new Vector3();
  for (let step = 0; step < 60; step++) {
    position.copy(target).addScaledVector(forward, -distance);
    let [low, high, wide] = [Infinity, -Infinity, 0];
    for (const point of points) {
      rel.subVectors(point, position);
      const depth = rel.dot(forward);
      const y = rel.dot(up) / (depth * tan);
      wide = Math.max(wide, Math.abs(rel.x) / (depth * tan * aspect));
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    target.addScaledVector(up, ((high + low) / 2) * distance * tan * 0.8);
    const k = Math.max(wide / shot.margin, (high - low) / 2 / shot.margin);
    distance *= 1 + (k - 1) * 0.8;
  }
  position.copy(target).addScaledVector(forward, -distance);
  return { position, target, distance, fov: fovOf(shot.lens), tan };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);

/**
 * Moves the camera to `shot`, easing pitch, lens and framing together over `duration` ms, and publishes pixels per metre.
 * `clear` keeps that many pixels at the canvas's foot out of the framing (controls over the scene stand there): the
 * shot is fitted to the canvas above them, and the view runs on below unframed. With `holdZoom`, pixels per metre is
 * published only once a move ends: each new value rebuilds every outline's hull, which mid-move costs whole frames.
 */
export function FrontalRig({
  shot,
  duration,
  clear = 0,
  holdZoom = false,
  children,
}: {
  shot: Shot;
  duration: number;
  clear?: number;
  holdZoom?: boolean;
  children: ReactNode;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const from = useRef<Shot>(shot);
  const shown = useRef<Shot>(shot);
  const started = useRef(0);
  const [zoom, setZoom] = useState(400);
  useEffect(() => {
    from.current = shown.current;
    started.current = performance.now();
    invalidate();
  }, [shot, invalidate]);
  useEffect(() => invalidate(), [clear, invalidate]);
  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const { size } = state;
    const u = duration === 0 ? 1 : Math.min(1, (performance.now() - started.current) / duration);
    const e = ease(u);
    const a = from.current;
    const mix = (i: 0 | 1 | 2, key: "min" | "max") => lerp(a.box[key][i], shot.box[key][i], e);
    const now: Shot = {
      pitch: lerp(a.pitch, shot.pitch, e),
      lens: lerp(a.lens, shot.lens, e),
      margin: lerp(a.margin, shot.margin, e),
      box: { min: [mix(0, "min"), mix(1, "min"), mix(2, "min")], max: [mix(0, "max"), mix(1, "max"), mix(2, "max")] },
    };
    shown.current = now;
    const height = Math.max(1, size.height - clear);
    const framed = fit(now, size.width / height);
    camera.fov = framed.fov;
    camera.near = 0.05;
    camera.far = 40;
    camera.aspect = size.width / height;
    if (clear > 0) camera.setViewOffset(size.width, height, 0, 0, size.width, size.height);
    else camera.clearViewOffset();
    camera.position.copy(framed.position);
    camera.lookAt(framed.target);
    camera.updateProjectionMatrix();
    const perMetre = height / (2 * framed.distance * framed.tan);
    const stepped = 2 ** (Math.round(Math.log2(perMetre) * 12) / 12);
    if (!holdZoom || u === 1) setZoom(stepped);
    if (u < 1) invalidate();
  });
  return <Zoom value={zoom}>{children}</Zoom>;
}

/** A perspective canvas whose camera only ever pitches: on demand, hard shadows, no tone mapping (token colours stay exact). */
export function FrontalCanvas({
  shot,
  duration = 700,
  children,
  label,
  onPointerMissed,
}: {
  shot: Shot;
  duration?: number;
  children: ReactNode;
  label?: string;
  onPointerMissed?: () => void;
}) {
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: BasicShadowMap }}
      gl={{ antialias: true }}
      camera={{ fov: fovOf(shot.lens), position: [0, 2, 3] }}
      style={{ position: "absolute", inset: 0 }}
      aria-label={label}
      onPointerMissed={onPointerMissed}
      raycaster={{ params: { Line: { threshold: 0.001 }, Points: { threshold: 0.001 }, Mesh: {}, LOD: {}, Sprite: {} } }}
    >
      <FrontalRig shot={shot} duration={duration}>
        {children}
      </FrontalRig>
    </Canvas>
  );
}
