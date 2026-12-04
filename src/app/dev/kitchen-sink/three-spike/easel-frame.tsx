"use client";

import { useEffect, useMemo } from "react";
import { type CanvasTexture, Euler, type Material, Matrix4, Quaternion, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Board, Kit, Part, taperedPost } from "@/components/three/desk-model";
import { CARD_Z, cardSlot, EASEL, Pin } from "@/components/three/easel";
import type { Shot } from "@/components/three/frontal";
import type { Palette } from "@/components/three/palette";
import { Inked, paperRamp, useDisposeAll } from "@/components/three/props";
import { Block } from "@/components/three/solid";
import { AXIS, grainUV } from "@/components/three/wood";

const { board: B, card: C, ledge: L, leg, name: N } = EASEL;

/**
 * T231's easel with its ledge raised by `raise` metres: the front legs and the rear prop grow by that much at the top,
 * so the feet stay where they are and the board, ledge and name board all go up together. At 0 it is the shipped easel.
 */
export function easelFrame(raise: number) {
  const headY = EASEL.head.y + raise;
  const legZ = (y: number) => EASEL.foot.z + (EASEL.head.z - EASEL.foot.z) * (y / headY);
  const legX = (y: number) => EASEL.foot.half + (EASEL.head.half - EASEL.foot.half) * (y / headY);
  const lean = Math.atan2(EASEL.foot.z - EASEL.head.z, headY);
  const ledgeY = L.y + raise;
  const rise = (B.height / 2) * Math.cos(lean);
  const boardAt = new Vector3(0, ledgeY + L.height / 2 + rise, legZ(ledgeY + rise) + leg.foot / 2 + B.thickness / 2 + 0.004);
  const boardTurn = new Quaternion().setFromEuler(new Euler(-lean, 0, 0));
  const nameY = ledgeY - L.height / 2 - N.height / 2;
  return {
    raise,
    legX,
    legZ,
    ledgeY,
    ledgeZ: legZ(ledgeY) + leg.foot / 2 + L.depth / 2 - 0.01,
    nameY,
    nameZ: legZ(nameY - N.height / 2) + leg.foot / 2 + N.thickness / 2,
    boardAt,
    boardTurn,
    matrix: new Matrix4().compose(boardAt, boardTurn, new Vector3(1, 1, 1)),
    posts: {
      left: [new Vector3(-EASEL.head.half, headY, EASEL.head.z), new Vector3(-EASEL.foot.half, 0, EASEL.foot.z)],
      right: [new Vector3(EASEL.head.half, headY, EASEL.head.z), new Vector3(EASEL.foot.half, 0, EASEL.foot.z)],
      rear: [new Vector3(EASEL.rear.head[0], EASEL.rear.head[1] + raise, EASEL.rear.head[2]), new Vector3(...EASEL.rear.foot)],
    },
  };
}

export type Frame = ReturnType<typeof easelFrame>;

/** The easel framed whole, as T231 frames it, with the extra height of a raised ledge. */
export const easelShot = (frame: Frame, wide = 0.46): Shot => ({
  pitch: 6,
  lens: 40,
  box: { min: [-wide, 0, -0.1], max: [wide, 1.9 + frame.raise, 0.2] },
  margin: 0.92,
});

const local = new Matrix4();
const euler = new Euler();
const turn = new Quaternion();
const unit = new Vector3(1, 1, 1);
const scratch = new Vector3();

/** A point and turn on the board face (board space, `z` off the face) in world space. */
export function onFrameBoard(frame: Frame, x: number, y: number, z: number, roll: number, position: Vector3, quaternion: Quaternion) {
  local.compose(scratch.set(x, y, z), turn.setFromEuler(euler.set(0, 0, roll)), unit);
  local.premultiply(frame.matrix).decompose(position, quaternion, scratch);
}

function Post({ from, to, shift }: { from: Vector3; to: Vector3; shift: number }) {
  const length = from.distanceTo(to);
  const geometry = useMemo(() => grainUV(taperedPost(leg.top, leg.foot, length, 0.003), AXIS.y, { shift: [shift, 0.3] }), [length, shift]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const quaternion = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), to.clone().sub(from).normalize()), [from, to]);
  return (
    <group position={from} quaternion={quaternion}>
      <Part geometry={geometry} floor={-length} receive={false} />
    </group>
  );
}

/** The easel of `easel.tsx` on a frame of any height: legs, ledge and lip, the name board and its plate, the board. */
export function StudioEasel({ frame, palette, wood, plate }: { frame: Frame; palette: Palette; wood: [Material, Material]; plate?: CanvasTexture }) {
  const kit = useMemo(() => ({ wood, palette }), [wood, palette]);
  const parts = useMemo(() => ({ plate: new RoundedBoxGeometry(N.plate.width, N.plate.height, N.plate.thickness, 1, 0.0005) }), []);
  useDisposeAll(parts);
  const { posts } = frame;
  return (
    <Kit value={kit}>
      <Post from={posts.left[0]} to={posts.left[1]} shift={0.1} />
      <Post from={posts.right[0]} to={posts.right[1]} shift={0.6} />
      <Post from={posts.rear[0]} to={posts.rear[1]} shift={0.35} />
      <Board size={[L.width, L.height, L.depth]} at={[0, frame.ledgeY, frame.ledgeZ]} grain="x" />
      <Board size={[L.width, 0.03, 0.012]} at={[0, frame.ledgeY + L.height / 2 + 0.012, frame.ledgeZ + L.depth / 2 - 0.006]} grain="x" />
      <Board size={[N.width, N.height, N.thickness]} at={[0, frame.nameY, frame.nameZ]} grain="x" shift={[0.37, 0.12]} />
      <group position={[0, frame.nameY, frame.nameZ + N.thickness / 2 + N.plate.thickness / 2 + 0.0002]}>
        <Inked geometry={parts.plate} colour={palette.sheetShade} line={palette.line} receive={false} />
        {plate && (
          <mesh position={[0, 0, N.plate.thickness / 2 + 0.0002]}>
            <planeGeometry args={[N.plate.width - 0.0008, N.plate.height - 0.0008]} />
            <meshToonMaterial map={plate} gradientMap={paperRamp()} />
          </mesh>
        )}
      </group>
      <group position={frame.boardAt} quaternion={frame.boardTurn}>
        <Board size={[B.width, B.height, B.thickness]} at={[0, 0, 0]} grain="y" shift={[0.2, 0.1]} />
        <mesh position={[0, 0, B.thickness / 2 + 0.0006]} receiveShadow>
          <planeGeometry args={[B.width - 2 * B.border, B.height - 2 * B.border]} />
          <meshToonMaterial color={palette.sheetShade} gradientMap={paperRamp()} />
        </mesh>
      </group>
    </Kit>
  );
}

/** Six cards pinned to the board, as T218 draws them. */
export function FrameCards({ frame, palette, faces }: { frame: Frame; palette: Palette; faces: (CanvasTexture | undefined)[] }) {
  return (
    <>
      {faces.map((face, i) => {
        const s = cardSlot(i, faces.length);
        const position = new Vector3();
        const quaternion = new Quaternion();
        onFrameBoard(frame, s.x, s.y, CARD_Z, s.roll, position, quaternion);
        const pin = new Vector3();
        onFrameBoard(frame, s.x + C.width / 2 - 0.024, s.y + C.height / 2 - 0.022, CARD_Z + 0.001, 0, pin, new Quaternion());
        return (
          <group key={i}>
            <group position={position} quaternion={quaternion}>
              <Block size={[C.width, C.height, 0.0012]} colour={palette.sheet} line={palette.line} receive />
              {face && (
                <mesh position={[0, 0, 0.0007]} receiveShadow>
                  <planeGeometry args={[C.width, C.height]} />
                  <meshToonMaterial map={face} gradientMap={paperRamp()} />
                </mesh>
              )}
            </group>
            <group position={pin} quaternion={quaternion}>
              <Pin palette={palette} />
            </group>
          </group>
        );
      })}
    </>
  );
}
