"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { SceneCanvas } from "@/components/three/scene-canvas";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BasicShadowMap, type PerspectiveCamera, Vector3 } from "three";
import { Zoom } from "./zoom";

/** Vertical field of view for a lens on a full-frame (24 mm tall) sensor. */
export const fovOf = (lens: number) => (2 * Math.atan(12 / lens) * 180) / Math.PI;

export type Box = { min: readonly [number, number, number]; max: readonly [number, number, number] };
export type Shot = { pitch: number; lens: number; box: Box; margin: number };
/** A shot the rig rewrites in place each frame of a move. */
type Moving = { pitch: number; lens: number; margin: number; box: { min: [number, number, number]; max: [number, number, number] } };

const forward = new Vector3();
const up = new Vector3();
const rel = new Vector3();
const points = Array.from({ length: 8 }, () => new Vector3());
const framed = { position: new Vector3(), target: new Vector3(), distance: 0, fov: 0, tan: 0 };

/**
 * Frames a box with a camera on the box's own centre line in x (x = 0 for every centred shot), pitched down by `pitch`
 * degrees, with no yaw and no roll: it moves along its own view axis to fit and along its up axis to centre, so only
 * the vertical angle is ever free. Only the easel chest's close-ups use an off-centre box. The result is shared and
 * overwritten by the next call (the rig calls it every frame of a move, and allocates nothing).
 */
export function fit(shot: Shot, aspect: number) {
  const p = (shot.pitch * Math.PI) / 180;
  const tan = Math.tan((fovOf(shot.lens) * Math.PI) / 360);
  forward.set(0, -Math.sin(p), -Math.cos(p));
  up.set(0, Math.cos(p), -Math.sin(p));
  const { min, max } = shot.box;
  points.forEach((point, i) => point.set(i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]));
  const { target, position } = framed;
  target.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  let distance = 3;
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
  framed.distance = distance;
  framed.fov = fovOf(shot.lens);
  framed.tan = tan;
  return framed;
}

/** Pixels per metre at a framed distance, stepped to twelfths of an octave so outlines rebuild only on a real change. */
const steppedZoom = (height: number, distance: number, tan: number) =>
  2 ** (Math.round(Math.log2(height / (2 * distance * tan)) * 12) / 12);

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
  const size = useThree((state) => state.size);
  const from = useRef<Shot>(shot);
  const shown = useRef<Shot>(shot);
  const first = useRef(true);
  /** No move on mount: the camera starts on its shot. */
  const started = useRef(-Infinity);
  const now = useRef<Moving>({ pitch: 0, lens: 0, margin: 0, box: { min: [0, 0, 0], max: [0, 0, 0] } });
  /** The first shot's own zoom, so every outline is built once, at its width, rather than first at a guess. */
  const [zoom, setZoom] = useState(() => {
    const height = Math.max(1, size.height - clear);
    const framed = fit(shot, size.width / height);
    return steppedZoom(height, framed.distance, framed.tan);
  });
  useEffect(() => {
    if (first.current) {
      first.current = false;
      invalidate();
      return;
    }
    const at = shown.current;
    from.current = { pitch: at.pitch, lens: at.lens, margin: at.margin, box: { min: [...at.box.min], max: [...at.box.max] } };
    started.current = performance.now();
    invalidate();
  }, [shot, invalidate]);
  useEffect(() => invalidate(), [clear, invalidate]);
  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const u = duration === 0 ? 1 : Math.min(1, (performance.now() - started.current) / duration);
    const e = ease(u);
    const a = from.current;
    const moving = now.current;
    moving.pitch = lerp(a.pitch, shot.pitch, e);
    moving.lens = lerp(a.lens, shot.lens, e);
    moving.margin = lerp(a.margin, shot.margin, e);
    for (let i = 0; i < 3; i++) {
      moving.box.min[i] = lerp(a.box.min[i], shot.box.min[i], e);
      moving.box.max[i] = lerp(a.box.max[i], shot.box.max[i], e);
    }
    shown.current = moving;
    const height = Math.max(1, state.size.height - clear);
    const framed = fit(moving, state.size.width / height);
    camera.fov = framed.fov;
    camera.near = 0.05;
    camera.far = 40;
    camera.aspect = state.size.width / height;
    if (clear > 0) camera.setViewOffset(state.size.width, height, 0, 0, state.size.width, state.size.height);
    else camera.clearViewOffset();
    camera.position.copy(framed.position);
    camera.lookAt(framed.target);
    camera.updateProjectionMatrix();
    const stepped = steppedZoom(height, framed.distance, framed.tan);
    if ((!holdZoom || u === 1) && stepped !== zoom) setZoom(stepped);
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
    <SceneCanvas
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
    </SceneCanvas>
  );
}
