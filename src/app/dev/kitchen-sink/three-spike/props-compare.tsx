"use client";

import { useMemo } from "react";
import { CylinderGeometry, ExtrudeGeometry } from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { PAWN_PATH } from "@/puzzles/_shared/chess-board/piece-paths";
import type { Palette } from "@/components/three/palette";
import { Bishop, Book, Pawn, Pencil } from "@/components/three/props";
import { Block, Solid } from "@/components/three/solid";
import { usePalette } from "@/components/three/use-palette";
import { DeskBase, SpikeCanvas } from "./scene-kit";

function extrudedPawn() {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${PAWN_PATH}"/></svg>`);
  const geometry = new ExtrudeGeometry(
    paths.flatMap((path) => path.toShapes()),
    { depth: 6, bevelEnabled: false },
  );
  geometry.translate(-22.5, -24.25, 0);
  geometry.scale(0.04, 0.04, 0.04);
  return geometry;
}

function Scene({ palette }: { palette: Palette }) {
  const current = useMemo(() => extrudedPawn(), []);
  const pencil = useMemo(() => new CylinderGeometry(0.07, 0.07, 1.3, 6).rotateZ(Math.PI / 2), []);
  const common = { colour: palette.sheet, line: palette.line };
  return (
    <>
      <DeskBase palette={palette} />
      <Solid {...common} geometry={current} position={[-2.6, 0.1, -1.5]} rotation={[-Math.PI / 2, 0, 0]} />
      <Pawn palette={palette} position={[1.2, 0, -1.5]} />
      <Bishop palette={palette} position={[2.4, 0, -1.5]} facing={Math.PI / 4} />
      <Solid line={palette.line} colour={palette.red} geometry={pencil} position={[-2.6, 0.07, 0.2]} rotation={[0, 0.4, 0]} />
      <Pencil palette={palette} position={[1.6, 0, 0.2]} rotation={[0, 0.4, 0]} />
      <Block line={palette.line} colour={palette.sheetShade} size={[0.9, 0.22, 0.7]} position={[-2.6, 0.11, 1.6]} rotation={[0, 0.3, 0]} />
      <Book palette={palette} cover={palette.blood} position={[1.8, 0, 1.6]} rotation={[0, 0.3, 0]} />
    </>
  );
}

/** T162's props (left) beside the modelled ones (right): pawn and bishop, pencil, book. */
export function PropsCompare() {
  const palette = usePalette();
  return (
    <div className="flex flex-col gap-2" data-dev="props">
      <p className="text-sm">Left: the T162 props. Right: the modelled props the Desk uses. Rows: pieces, pencil, book.</p>
      <div className="relative h-[640px] w-full overflow-hidden border-2 border-border">
        {palette && (
          <SpikeCanvas frame={{ width: 10.4, height: 6.6 }} aria-label="Current props beside modelled props">
            <Scene palette={palette} />
          </SpikeCanvas>
        )}
      </div>
    </div>
  );
}
