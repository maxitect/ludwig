"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  type CanvasTexture,
  CylinderGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  type Material,
  Shape,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Kit, Part } from "@/components/three/desk-model";
import type { Palette } from "@/components/three/palette";
import { Book, Inked, paperRamp, Scaled, useDisposeAll } from "@/components/three/props";
import { Block } from "@/components/three/solid";
import { Tied } from "@/components/three/tied";
import { AXIS, grainUV } from "@/components/three/wood";
import { SHEET } from "./model";

type At = [number, number, number];

/** A flat outline from `shape`, `depth` thick, lying on the desk: the shape's +y runs towards the player. */
function lying(shape: Shape, depth: number, bevel = 0) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, depth - bevel, 0);
  return geometry;
}

/** A rectangle from (x0, y0) to (x1, y1) whose corners in `round` (by y end: "low" or "high") have radius `r`. */
function plate(x0: number, y0: number, x1: number, y1: number, r: number, round: "high" | "both") {
  const shape = new Shape();
  const low = round === "both" ? r : 0;
  shape.moveTo(x0 + low, y0);
  shape.lineTo(x1 - low, y0);
  if (low) shape.quadraticCurveTo(x1, y0, x1, y0 + low);
  shape.lineTo(x1, y1 - r);
  shape.quadraticCurveTo(x1, y1, x1 - r, y1);
  shape.lineTo(x0 + r, y1);
  shape.quadraticCurveTo(x0, y1, x0, y1 - r);
  shape.lineTo(x0, y0 + low);
  if (low) shape.quadraticCurveTo(x0, y0, x0 + low, y0);
  return shape;
}

/** A label lying flat, printed with `texture`. */
function Printed({ texture, size, position }: { texture: CanvasTexture; size: [number, number]; position: At }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} receiveShadow>
      <planeGeometry args={size} />
      <meshToonMaterial map={texture} gradientMap={paperRamp()} />
    </mesh>
  );
}

export const TAB = { width: 0.25, under: 0.03, out: 0.046, thickness: 0.0012, inset: 0.012 } as const;

/** An index tab under a pile, sticking out towards the player and printed with the pile's name. */
export function PileTab({ palette, label, position, onPress }: { palette: Palette; label?: CanvasTexture; position: At; onPress?: (event: ThreeEvent<MouseEvent>) => void }) {
  const geometry = useMemo(() => lying(plate(-TAB.width / 2, -TAB.under, TAB.width / 2, TAB.out, 0.008, "high"), TAB.thickness), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={position} onClick={onPress}>
      <Inked geometry={geometry} colour={palette.sheetShade} line={palette.line} outline="edges" />
      {label && <Printed texture={label} size={[TAB.width - 0.02, TAB.out - 0.008]} position={[0, TAB.thickness + 0.0003, TAB.out / 2 - 0.002]} />}
    </group>
  );
}

const CASEBOOK_SCALE = 0.25;

/** The Casebook: a closed book in `blood` with its name on a paper label. */
export function Casebook({ palette, label, position, onPress, visible = true }: { palette: Palette; label?: CanvasTexture; position: At; onPress: (event: ThreeEvent<MouseEvent>) => void; visible?: boolean }) {
  return (
    <group onClick={onPress} visible={visible}>
      <Scaled by={CASEBOOK_SCALE} position={position}>
        <Book
          palette={palette}
          cover={palette.blood}
          position={[0, 0, 0]}
          label={label && <Printed texture={label} size={[0.52, 0.19]} position={[0, 0, 0]} />}
        />
      </Scaled>
    </group>
  );
}

export const TRAY = { width: SHEET.width + 0.022, depth: SHEET.depth + 0.024, wall: 0.004, back: 0.05, front: 0.022, floor: 0.005 } as const;

/** A pressed-steel out-tray: a rounded floor, raked side cheeks, a tall back, a low front with a finger notch, rolled lips. */
export function OutTray({ palette, count, top, position }: { palette: Palette; count: number; top?: CanvasTexture; position: At }) {
  const { width: w, depth: d, wall: t, back, front, floor } = TRAY;
  const parts = useMemo(() => {
    const cheek = new Shape();
    cheek.moveTo(-d / 2, 0);
    cheek.lineTo(d / 2, 0);
    cheek.lineTo(d / 2, front - 0.004);
    cheek.quadraticCurveTo(d / 2, front, d / 2 - 0.004, front);
    cheek.lineTo(-d / 2 + 0.03, back - 0.006);
    cheek.quadraticCurveTo(-d / 2, back, -d / 2, back - 0.012);
    cheek.closePath();
    const side = new ExtrudeGeometry(cheek, { depth: t, bevelEnabled: false, curveSegments: 10 }).rotateY(-Math.PI / 2).translate(t / 2, 0, 0);
    const lip = new Shape();
    const notch = 0.032;
    lip.moveTo(-w / 2, 0);
    lip.lineTo(w / 2, 0);
    lip.lineTo(w / 2, front);
    lip.lineTo(notch, front);
    lip.absarc(0, front, notch, 0, Math.PI, true);
    lip.lineTo(-w / 2, front);
    lip.closePath();
    const panel = new ExtrudeGeometry(lip, { depth: t, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -t / 2);
    return {
      floor: new RoundedBoxGeometry(w, floor, d, 2, 0.0018),
      side,
      front: panel,
      back: new RoundedBoxGeometry(w, back, t, 2, 0.0015),
      roll: new CylinderGeometry(0.003, 0.003, w, 12).rotateZ(Math.PI / 2),
    };
  }, [w, d, t, back, front, floor]);
  useDisposeAll(parts);
  const common = { line: palette.line, colour: palette.sheetShade };
  const shown = Math.max(0, count);
  return (
    <group position={position}>
      <Inked {...common} geometry={parts.floor} floor={0} position={[0, floor / 2, 0]} />
      <Inked {...common} geometry={parts.side} floor={0} position={[-w / 2 + t / 2, 0, 0]} />
      <Inked {...common} geometry={parts.side} floor={0} position={[w / 2 - t / 2, 0, 0]} />
      <Inked {...common} geometry={parts.back} floor={0} position={[0, back / 2, -d / 2 + t / 2]} />
      <Inked {...common} geometry={parts.roll} position={[0, back, -d / 2 + t / 2]} />
      <Inked {...common} geometry={parts.front} floor={0} position={[0, 0, d / 2 - t / 2]} />
      {Array.from({ length: shown }, (_, i) => (
        <group key={i} position={[Math.sin((i + 1) * 78.2) * 0.002, floor + (i + 0.5) * SHEET.thickness, Math.sin((i + 1) * 37.7) * 0.0015]} rotation={[0, Math.sin((i + 1) * 12.9) * 0.008, 0]}>
          <Block size={[SHEET.width, SHEET.thickness, SHEET.depth]} colour={palette.sheet} line={palette.line} />
          {i === shown - 1 && top && <Printed texture={top} size={[SHEET.width, SHEET.depth]} position={[0, SHEET.thickness / 2 + 0.0002, 0]} />}
        </group>
      ))}
    </group>
  );
}

/** The edges of the leaves of a pad `w x h`, `t` thick: ruled lines down both sides and along the foot. */
function pageEdges(w: number, h: number, t: number, leaves = 6) {
  const lines: number[] = [];
  for (let i = 1; i < leaves; i++) {
    const z = -t / 2 + (t * i) / leaves;
    for (const x of [-w / 2 - 0.0002, w / 2 + 0.0002]) lines.push(x, -h / 2, z, x, h / 2 - 0.006, z);
    lines.push(-w / 2, -h / 2 - 0.0002, z, w / 2, -h / 2 - 0.0002, z);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(lines), 3));
  return geometry;
}

export const PAD = { width: 0.11, height: 0.13, thickness: 0.014, lean: (16 * Math.PI) / 180 } as const;

/** A tear-off calendar pad on a steel easel, leaning back so its page faces the player; the page shows the streak. */
export function CalendarPad({ palette, page, position }: { palette: Palette; page?: CanvasTexture; position: At }) {
  const { width: w, height: h, thickness: t, lean } = PAD;
  const parts = useMemo(() => {
    const cheek = new Shape();
    cheek.moveTo(0.008, 0);
    cheek.lineTo(0.006, 0.006);
    cheek.lineTo(-0.017, 0.084);
    cheek.quadraticCurveTo(-0.021, 0.089, -0.025, 0.083);
    cheek.lineTo(-0.036, 0.004);
    cheek.lineTo(-0.036, 0);
    cheek.closePath();
    return {
      base: new RoundedBoxGeometry(w + 0.012, 0.005, 0.075, 2, 0.0018),
      cheek: new ExtrudeGeometry(cheek, { depth: 0.003, bevelEnabled: false, curveSegments: 8 }).rotateY(-Math.PI / 2).translate(0.0015, 0, 0),
      block: new RoundedBoxGeometry(w, h, t, 2, 0.0012),
      bar: new CylinderGeometry(0.0055, 0.0055, w + 0.006, 16).rotateZ(Math.PI / 2),
      leaves: pageEdges(w, h, t),
    };
  }, [w, h, t]);
  useDisposeAll(parts);
  const metal = { line: palette.line, colour: palette.sheetShade };
  const z = 0.012;
  return (
    <group position={position}>
      <Inked {...metal} geometry={parts.base} floor={0} position={[0, 0.0025, 0]} />
      <Inked {...metal} geometry={parts.cheek} floor={-0.005} position={[-w / 2 + 0.014, 0.005, 0]} />
      <Inked {...metal} geometry={parts.cheek} floor={-0.005} position={[w / 2 - 0.014, 0.005, 0]} />
      <group position={[0, 0.006, z]} rotation={[-lean, 0, 0]}>
        <Inked geometry={parts.block} colour={palette.sheet} line={palette.line} outline="both" floor={-h / 2} position={[0, h / 2, 0]} ramp={paperRamp()} />
        <lineSegments geometry={parts.leaves} position={[0, h / 2, 0]}>
          <lineBasicMaterial color={palette.line} />
        </lineSegments>
        <Inked geometry={parts.bar} colour={palette.red} line={palette.line} position={[0, h, 0]} receive={false} />
        {page && (
          <mesh position={[0, h / 2 - 0.004, t / 2 + 0.0003]} receiveShadow>
            <planeGeometry args={[w - 0.006, h - 0.014]} />
            <meshToonMaterial map={page} gradientMap={paperRamp()} />
          </mesh>
        )}
      </group>
    </group>
  );
}

export const FOLDER = { width: 0.305, depth: 0.228, board: 0.0012, papers: 0.004, tab: { width: 0.09, out: 0.016, from: 0.06 } } as const;

/**
 * A manila case file lying flat: a back board with an index tab along its far edge, the report's papers between the
 * boards (their edges showing down the right side) and a front cover printed with the file's label. The back's hull
 * stops inside the board, under its top: the hull's usual 2 mm floor is above a 1.2 mm board and capped the tab in ink.
 */
export function CaseFolder({ palette, cover, position, rotation }: { palette: Palette; cover?: CanvasTexture; position: At; rotation?: At }) {
  const { width: w, depth: d, board, papers, tab } = FOLDER;
  const parts = useMemo(() => {
    const back = new Shape();
    back.moveTo(-w / 2, d / 2);
    back.lineTo(w / 2, d / 2);
    back.lineTo(w / 2, -d / 2);
    back.lineTo(w / 2 - tab.from, -d / 2);
    back.lineTo(w / 2 - tab.from - 0.006, -d / 2 - tab.out);
    back.lineTo(w / 2 - tab.from - tab.width + 0.006, -d / 2 - tab.out);
    back.lineTo(w / 2 - tab.from - tab.width, -d / 2);
    back.lineTo(-w / 2, -d / 2);
    back.closePath();
    return {
      back: lying(back, board),
      papers: new RoundedBoxGeometry(w - 0.018, papers, d - 0.012, 1, 0.0006),
      front: new RoundedBoxGeometry(w - 0.006, board, d, 1, 0.0005),
    };
  }, [w, d, board, papers, tab]);
  useDisposeAll(parts);
  return (
    <group position={position} rotation={rotation}>
      <Inked geometry={parts.back} colour={palette.sheetShade} line={palette.line} outline="both" floor={-board} ramp={paperRamp()} />
      <Inked geometry={parts.papers} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} position={[0.007, board + papers / 2, 0.002]} />
      <Inked geometry={parts.front} colour={palette.sheetShade} line={palette.line} outline="both" ramp={paperRamp()} position={[-0.003, board + papers + board / 2, 0]} />
      {cover && <Printed texture={cover} size={[w - 0.006, d]} position={[-0.003, 2 * board + papers + 0.0003, 0]} />}
    </group>
  );
}

/**
 * The nameplate in metres: a walnut wedge (`depth` deep, `height` tall at the back, a `lip` at the front, the top flat
 * back from `crest`) whose raked face carries a nickel `plate` engraved with the player's name.
 */
export const NAMEPLATE = {
  width: 0.32,
  depth: 0.07,
  height: 0.06,
  lip: 0.004,
  crest: 0.0034,
  bevel: 0.0012,
  plate: { width: 0.298, height: 0.052, thickness: 0.0012 },
} as const;

function wedgeProfile(inset = 0) {
  const { depth: d, height: h, lip, crest } = NAMEPLATE;
  const shape = new Shape();
  shape.moveTo(-d / 2 + inset, inset);
  shape.lineTo(d / 2 - inset, inset);
  shape.lineTo(d / 2 - inset, lip);
  shape.lineTo(crest, h - inset);
  shape.lineTo(-d / 2 + inset, h - inset);
  shape.closePath();
  return shape;
}

/** The wedge extruded along x, centred on x = 0, its foot at y = 0 and its face towards +z. */
function wedgeGeometry(bevel: number) {
  const { width } = NAMEPLATE;
  return new ExtrudeGeometry(wedgeProfile(bevel), {
    depth: width - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  })
    .rotateY(-Math.PI / 2)
    .translate(width / 2 - bevel, 0, 0);
}

/** A mid-century desk nameplate: a walnut wedge with an engraved nickel plate on its raked face, facing the player. */
export function Nameplate({ palette, wood, face, position }: { palette: Palette; wood: [Material, Material]; face?: CanvasTexture; position: At }) {
  const { depth: d, height: h, lip, crest, bevel, plate } = NAMEPLATE;
  const [x, y, z] = position;
  const parts = useMemo(() => {
    const [solid, sharp] = [wedgeGeometry(bevel), wedgeGeometry(0).scale(0.998, 0.998, 0.998)];
    const made = {
      wedge: grainUV(solid, AXIS.x, { origin: [x, y, z], shift: [0.41, 0.23] }),
      crease: new EdgesGeometry(sharp),
      plate: new RoundedBoxGeometry(plate.width, plate.height, plate.thickness, 1, 0.0005),
    };
    solid.dispose();
    sharp.dispose();
    return made;
  }, [bevel, plate, x, y, z]);
  useDisposeAll(parts);
  const kit = useMemo(() => ({ wood, palette }), [wood, palette]);
  const [run, rise] = [d / 2 - crest, h - lip];
  const rake = Math.atan2(run, rise);
  const normal = [Math.cos(rake), Math.sin(rake)] as const;
  const middle = [(d / 2 + crest) / 2, (lip + h) / 2] as const;
  const out = plate.thickness / 2 + 0.0002;
  return (
    <group position={position}>
      <Kit value={kit}>
        <Part geometry={parts.wedge} crease={parts.crease} floor={0} />
      </Kit>
      <group position={[0, middle[1] + normal[1] * out, middle[0] + normal[0] * out]} rotation={[-rake, 0, 0]}>
        <Inked geometry={parts.plate} colour={palette.sheetShade} line={palette.line} receive={false} />
        {face && (
          <mesh position={[0, 0, plate.thickness / 2 + 0.0002]}>
            <planeGeometry args={[plate.width - 0.0008, plate.height - 0.0008]} />
            <meshToonMaterial map={face} gradientMap={paperRamp()} />
          </mesh>
        )}
      </group>
    </group>
  );
}

export const NOTE = { width: 0.15, depth: 0.105, thickness: 0.0015 } as const;

/** A folded note tucked away on the desk, printed with what it is. */
export function FoundNote({ palette, face, position, rotation }: { palette: Palette; face?: CanvasTexture; position: At; rotation?: At }) {
  return (
    <group position={position} rotation={rotation}>
      <Block size={[NOTE.width, NOTE.thickness, NOTE.depth]} colour={palette.sheet} line={palette.line} position={[0, NOTE.thickness / 2, 0]} />
      {face && <Printed texture={face} size={[NOTE.width, NOTE.depth]} position={[0, NOTE.thickness + 0.0002, 0]} />}
    </group>
  );
}

/** The Snowed-In Case's file, in metres: a wallet a little larger than the drawer folders, a sheet thicker per step solved. */
export const TRAIL_FILE = { width: 0.32, depth: 0.24, board: 0.0014, papers: 0.002, paper: 0.0011, cord: 0.4, cordRadius: 0.0022 } as const;

/** The file's height with `solved` steps' papers in it. */
export const trailFileHeight = (solved: number) => 2 * TRAIL_FILE.board + TRAIL_FILE.papers + TRAIL_FILE.paper * solved;

/**
 * The Snowed-In Case's file lying flat (y up from its foot): a back board, the papers between the boards (their edges
 * showing down the right side), the printed cover, and the red cord tied once front to back over the bare board right
 * of the label, the bow halfway down, until the case is closed.
 */
export function TrailFile({ palette, cover, solved, closed }: { palette: Palette; cover?: CanvasTexture; solved: number; closed: boolean }) {
  const { width: w, depth: d, board } = TRAIL_FILE;
  const height = trailFileHeight(solved);
  const papers = height - 2 * board;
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
    <group>
      <Inked geometry={parts.back} colour={palette.sheetShade} line={palette.line} outline="both" floor={0} ramp={paperRamp()} position={[0, board / 2, 0]} />
      <Inked geometry={parts.papers} colour={palette.sheet} line={palette.line} outline="edges" ramp={paperRamp()} position={[0.005, board + papers / 2, 0.003]} />
      <Inked geometry={parts.front} colour={palette.sheetShade} line={palette.line} outline="both" ramp={paperRamp()} position={[-0.002, board + papers + board / 2, 0]} />
      {cover && <Printed texture={cover} size={[w - 0.004, d - 0.002]} position={[-0.002, height + 0.0003, 0]} />}
      {!closed && <Tied palette={palette} w={w} h={height} d={d} x={w * TRAIL_FILE.cord} once radius={TRAIL_FILE.cordRadius} edge={1} />}
    </group>
  );
}
