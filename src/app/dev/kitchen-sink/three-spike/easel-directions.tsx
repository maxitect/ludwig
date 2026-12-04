"use client";

import { useMemo } from "react";
import { type CanvasTexture, CylinderGeometry, Quaternion, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CalendarPad, TRAIL_FILE, TrailFile } from "@/components/desk/desk-scene/desk-props";
import type { DeskPlace } from "@/components/desk/desk-scene/model";
import { cardSlot, EASEL, Pin } from "@/components/three/easel";
import type { Palette } from "@/components/three/palette";
import { Inked, paperRamp, useDisposeAll } from "@/components/three/props";
import { Tied } from "@/components/three/tied";
import { type Frame, onFrameBoard } from "./easel-frame";

/** T239's file where it stands today: between the legs against the rear leg, its foot on the floor. */
const LEAN = (12 * Math.PI) / 180;
const rearZ = (y: number) => EASEL.rear.foot[2] + (EASEL.rear.head[2] - EASEL.rear.foot[2]) * (y / EASEL.rear.head[1]);
const FLOOR_FILE = [0, 0, rearZ(TRAIL_FILE.depth * Math.cos(LEAN)) + EASEL.leg.foot / 2 + TRAIL_FILE.depth * Math.sin(LEAN) + 0.006] as const;

export function FloorFile({ palette, cover }: { palette: Palette; cover?: CanvasTexture }) {
  return (
    <group position={[...FLOOR_FILE]} rotation={[Math.PI / 2 - LEAN, 0, 0]}>
      <group position={[0, 0, -TRAIL_FILE.depth / 2]}>
        <TrailFile palette={palette} cover={cover} solved={2} closed={false} />
      </group>
    </group>
  );
}

/** With no chest, the pad has no surface at the easel: it stands on the floor in front of the left foot. */
export function FloorPad({ palette, page }: { palette: Palette; page?: CanvasTexture }) {
  return <CalendarPad palette={palette} page={page} position={[-0.3, 0, 0.27]} />;
}

const PORTFOLIO = { width: 0.62, depth: 0.46, board: 0.004, gusset: 0.026, lean: (15 * Math.PI) / 180 } as const;
export const PLACES: readonly DeskPlace[] = ["left-top", "left-middle", "left-bottom", "right-top", "right-middle", "right-bottom"];

/**
 * Direction B: a grey board portfolio with a gusset, tied shut with red cord, leaning on the right front leg. Its six
 * divider tabs stand out of its top edge, one per drawer; a locked place is sealed in red wax across its tab.
 */
export function Portfolio({ palette, tabs, locked }: { palette: Palette; tabs: Map<string, CanvasTexture>; locked: readonly DeskPlace[] }) {
  const { width: w, depth: d, board, gusset } = PORTFOLIO;
  const parts = useMemo(
    () => ({
      back: new RoundedBoxGeometry(w, board, d, 1, 0.0012),
      papers: new RoundedBoxGeometry(w - 0.02, gusset, d - 0.016, 1, 0.001),
      front: new RoundedBoxGeometry(w - 0.004, board, d - 0.002, 1, 0.0012),
      tab: new RoundedBoxGeometry(0.082, 0.0016, 0.05, 1, 0.0006),
      seal: new CylinderGeometry(0.011, 0.012, 0.004, 24),
    }),
    [w, d, board, gusset],
  );
  useDisposeAll(parts);
  const height = 2 * board + gusset;
  const top = d * Math.cos(PORTFOLIO.lean);
  const legZ = EASEL.foot.z + (EASEL.head.z - EASEL.foot.z) * (top / EASEL.head.y);
  const footZ = legZ + EASEL.leg.foot / 2 + d * Math.sin(PORTFOLIO.lean) + height;
  return (
    <group position={[0.17, 0, footZ]} rotation={[Math.PI / 2 - PORTFOLIO.lean, 0, 0]}>
      <group position={[0, -height, -d / 2]}>
        <Inked geometry={parts.back} colour={palette.sheetShade} line={palette.line} floor={0} ramp={paperRamp()} position={[0, board / 2, 0]} />
        <Inked geometry={parts.papers} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} position={[0.004, board + gusset / 2, 0.003]} />
        {PLACES.map((place, i) => {
          const x = -w / 2 + 0.07 + i * ((w - 0.14) / 5);
          const sealed = locked.includes(place);
          return (
            <group key={place} position={[x, board + gusset * (0.2 + 0.12 * i), -d / 2 + 0.006 - (i % 2) * 0.006]}>
              <Inked geometry={parts.tab} colour={palette.sheet} line={palette.line} ramp={paperRamp()} receive={false} />
              {tabs.get(place) && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0009, -0.006]}>
                  <planeGeometry args={[0.078, 0.03]} />
                  <meshToonMaterial map={tabs.get(place)} gradientMap={paperRamp()} />
                </mesh>
              )}
              {sealed && <Inked geometry={parts.seal} colour={palette.red} line={palette.line} receive={false} position={[0, 0.002, 0.012]} />}
            </group>
          );
        })}
        <Inked geometry={parts.front} colour={palette.sheetShade} line={palette.line} ramp={paperRamp()} position={[-0.002, board + gusset + board / 2, 0]} />
        <Tied palette={palette} w={w - 0.004} h={height} d={d - 0.002} x={0} once radius={0.0022} edge={1} />
      </group>
    </group>
  );
}

const POCKET = { width: 0.33, height: 0.235, thickness: 0.004 } as const;

/**
 * Direction C: the board turned round on its ledge. Its back carries six grey board pockets pinned two by three where
 * the cards were, each with a typed label; a locked place's flap is sealed in red wax.
 */
export function BoardBack({ frame, palette, labels, locked }: { frame: Frame; palette: Palette; labels: Map<string, CanvasTexture>; locked: readonly DeskPlace[] }) {
  const parts = useMemo(
    () => ({
      pocket: new RoundedBoxGeometry(POCKET.width, POCKET.height, POCKET.thickness, 1, 0.001),
      sheet: new RoundedBoxGeometry(POCKET.width - 0.03, 0.05, 0.0012, 1, 0.0004),
      flap: new RoundedBoxGeometry(POCKET.width, 0.06, 0.0016, 1, 0.0005),
      seal: new CylinderGeometry(0.014, 0.015, 0.004, 28).rotateX(Math.PI / 2),
    }),
    [],
  );
  useDisposeAll(parts);
  return (
    <>
      {PLACES.map((place, i) => {
        const s = cardSlot(i, 6);
        const position = new Vector3();
        const quaternion = new Quaternion();
        onFrameBoard(frame, s.x, s.y, EASEL.board.thickness / 2 + POCKET.thickness / 2 + 0.001, s.roll * 0.5, position, quaternion);
        return (
          <group key={place} position={position} quaternion={quaternion}>
            <Inked geometry={parts.sheet} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} receive={false} position={[0.004, POCKET.height / 2 + 0.006, -0.001]} />
            <Inked geometry={parts.pocket} colour={palette.sheetShade} line={palette.line} ramp={paperRamp()} />
            <Inked geometry={parts.flap} colour={palette.sheetShade} line={palette.line} ramp={paperRamp()} receive={false} position={[0, POCKET.height / 2 - 0.03, POCKET.thickness / 2 + 0.001]} />
            {labels.get(place) && (
              <mesh position={[0, -0.03, POCKET.thickness / 2 + 0.0003]}>
                <planeGeometry args={[0.2, 0.05]} />
                <meshToonMaterial map={labels.get(place)} gradientMap={paperRamp()} />
              </mesh>
            )}
            {locked.includes(place) ? (
              <Inked geometry={parts.seal} colour={palette.red} line={palette.line} receive={false} position={[0, POCKET.height / 2 - 0.06, POCKET.thickness / 2 + 0.003]} />
            ) : (
              <group position={[0, POCKET.height / 2 - 0.018, POCKET.thickness / 2 + 0.002]}>
                <Pin palette={palette} />
              </group>
            )}
          </group>
        );
      })}
    </>
  );
}
