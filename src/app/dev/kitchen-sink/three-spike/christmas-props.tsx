"use client";

import { useMemo } from "react";
import type { CanvasTexture } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Faces } from "@/components/desk/desk-scene/sheet-art";
import type { Palette } from "@/components/three/palette";
import { Inked, paperRamp, useDisposeAll } from "@/components/three/props";
import { CORD, Tied } from "@/components/three/tied";

type At = [number, number, number];

export type TrailState = "teaser" | "open" | "part" | "closed";

/** What each state shows: steps released, steps solved, and the cover's line. */
export const TRAIL_STATES: Record<TrailState, { released: number; solved: number; line: string }> = {
  teaser: { released: 0, solved: 0, line: "FIRST CLUE 20 DECEMBER" },
  open: { released: 3, solved: 0, line: "3 OF 7 CLUES ARE IN" },
  part: { released: 5, solved: 3, line: "3 OF 7 SOLVED" },
  closed: { released: 7, solved: 7, line: "" },
};

/** The file's height on the desk with `solved` steps' papers in it. */
export const fileHeight = (solved: number) => 2 * TRAIL_FILE.board + 0.002 + TRAIL_FILE.paper * solved;

/** The trail's file, in metres: a manila wallet a little larger than the drawer folders, tied with red string. */
export const TRAIL_FILE = { width: 0.32, depth: 0.24, board: 0.0014, paper: 0.0011, cord: CORD } as const;

const loadFace = (weight: number, size: number, families: string) =>
  document.fonts.load(`${weight} ${size}px ${families.split(",")[0]}`).catch(() => []);

/**
 * The trail file's cover, 2 px to the millimetre: a typed hotel label with the case's name set large enough to read on
 * the easel, seven ruled boxes (a red tick for a solved step, a ruled diagonal for one not yet out), the state's line,
 * and the red CLOSED stamp once the accusation holds.
 */
export async function drawTrailCover(palette: Palette, faces: Faces, state: TrailState) {
  const [width, height] = [640, 480];
  await Promise.all([loadFace(700, 78, faces.display), loadFace(500, 24, faces.sans)]);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d context");
  const ink = palette.line.getStyle();
  const red = palette.red.getStyle();
  const paper = palette.sheet.getStyle();
  c.fillStyle = palette.sheetShade.getStyle();
  c.fillRect(0, 0, width, height);
  const label = { x: 32, y: 40, w: 512, h: 400 };
  c.fillStyle = paper;
  c.fillRect(label.x, label.y, label.w, label.h);
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.strokeRect(label.x, label.y, label.w, label.h);
  c.fillStyle = ink;
  c.textBaseline = "top";
  c.font = `500 24px ${faces.sans}`;
  c.fillText("HOLLIN MOOR HOTEL  ·  ROOM 12", label.x + 26, label.y + 22);
  c.fillRect(label.x + 26, label.y + 58, label.w - 52, 3);
  let size = 78;
  c.font = `700 ${size}px ${faces.display}`;
  while (c.measureText("THE SNOWED-IN").width > label.w - 52) {
    size -= 2;
    c.font = `700 ${size}px ${faces.display}`;
  }
  c.fillText("THE SNOWED-IN", label.x + 26, label.y + 82);
  c.fillText("CASE", label.x + 26, label.y + 82 + size * 1.02);

  const { released, solved, line } = TRAIL_STATES[state];
  const box = 50;
  const gap = airGap(label.w - 52, box);
  const top = label.y + 262;
  c.lineWidth = 3;
  for (let step = 0; step < 7; step++) {
    const x = label.x + 26 + step * (box + gap);
    c.strokeStyle = ink;
    c.strokeRect(x, top, box, box);
    c.fillStyle = ink;
    c.font = `500 18px ${faces.sans}`;
    c.fillText(String(step + 1), x + 4, top + 3);
    if (step >= released) {
      c.beginPath();
      c.moveTo(x, top + box);
      c.lineTo(x + box, top);
      c.stroke();
    } else if (step < solved) {
      c.save();
      c.strokeStyle = red;
      c.lineWidth = 8;
      c.lineCap = "square";
      c.beginPath();
      c.moveTo(x + 12, top + 28);
      c.lineTo(x + 22, top + 40);
      c.lineTo(x + 42, top + 12);
      c.stroke();
      c.restore();
    }
  }
  c.fillStyle = ink;
  let lineSize = 32;
  c.font = `700 ${lineSize}px ${faces.display}`;
  while (c.measureText(line).width > label.w - 52) {
    lineSize -= 1;
    c.font = `700 ${lineSize}px ${faces.display}`;
  }
  c.fillText(line, label.x + 26, top + box + 26);

  if (state === "closed") {
    c.save();
    c.translate(400, 408);
    c.rotate(-0.12);
    c.scale(0.8, 0.8);
    c.strokeStyle = red;
    c.lineWidth = 7;
    c.strokeRect(-130, -44, 260, 88);
    c.lineWidth = 2;
    c.strokeRect(-119, -33, 238, 66);
    c.fillStyle = red;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 52px ${faces.display}`;
    c.fillText("CLOSED", 0, 4);
    c.restore();
  }
  return canvas;
}

const airGap = (span: number, box: number) => (span - 7 * box) / 6;

/**
 * The Snowed-In Case's file: a manila wallet lying flat, its papers thickening with every step solved, tied with red
 * cord until the case is closed.
 */
export function TrailFile({ palette, cover, solved, closed, position, rotation }: { palette: Palette; cover?: CanvasTexture; solved: number; closed: boolean; position: At; rotation?: At }) {
  const { width: w, depth: d, board } = TRAIL_FILE;
  const papers = fileHeight(solved) - 2 * board;
  const height = fileHeight(solved);
  const parts = useMemo(
    () => ({
      back: new RoundedBoxGeometry(w, board, d, 1, 0.0005),
      papers: new RoundedBoxGeometry(w - 0.014, papers, d - 0.01, 1, 0.0006),
      front: new RoundedBoxGeometry(w - 0.004, board, d - 0.002, 1, 0.0005),
    }),
    [w, d, board, papers],
  );
  useDisposeAll(parts);
  return (
    <group position={position} rotation={rotation}>
      <Inked geometry={parts.back} colour={palette.sheetShade} line={palette.line} outline="both" floor={0} ramp={paperRamp()} position={[0, board / 2, 0]} />
      <Inked geometry={parts.papers} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} position={[0.005, board + papers / 2, 0.003]} />
      <Inked geometry={parts.front} colour={palette.sheetShade} line={palette.line} outline="both" ramp={paperRamp()} position={[-0.002, board + papers + board / 2, 0]} />
      {cover && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.002, height + 0.0003, 0]} receiveShadow>
          <planeGeometry args={[w - 0.004, d - 0.002]} />
          <meshToonMaterial map={cover} gradientMap={paperRamp()} />
        </mesh>
      )}
      {!closed && <Tied palette={palette} w={w} h={height} d={d} x={w * 0.4} once />}
    </group>
  );
}
