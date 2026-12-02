"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DeskHero } from "@/components/desk/desk-scene/desk-hero";
import { deskStacks } from "@/components/desk/desk-scene/model";

const BoardRoom = dynamic(() => import("./board-room"), { ssr: false });
const GearDaily = dynamic(() => import("./gear-daily"), { ssr: false });
const PropsCompare = dynamic(
  () => import("./props").then((m) => m.PropsCompare),
  { ssr: false },
);
const WorkingDesk = dynamic(
  () => import("./working-desk").then((m) => m.WorkingDesk),
  { ssr: false },
);
const DeskStudy = dynamic(
  () => import("./desk-study").then((m) => m.DeskStudy),
  { ssr: false },
);
const DrawingBoard = dynamic(
  () => import("./drawing-board").then((m) => m.DrawingBoard),
  { ssr: false },
);
const PreviewRaster = dynamic(
  () => import("./preview-compare").then((m) => m.PreviewRaster),
  { ssr: false },
);
const PreviewCss3d = dynamic(
  () => import("./preview-compare").then((m) => m.PreviewCss3d),
  { ssr: false },
);

const SAMPLE = deskStacks([
  { key: "flagship", name: "Flagship", solved: 4 },
  { key: "word", name: "Word", solved: 9 },
  { key: "logic", name: "Logic", solved: 6 },
  { key: "spatial", name: "Spatial", solved: 2 },
  { key: "cipher", name: "James's Notebooks", solved: 7 },
  { key: "numbers", name: "Numbers", solved: 3 },
]);

const CANDIDATES = ["desk", "board-room", "gear-daily", "preview-raster", "preview-css3d", "props", "working-desk", "desk-study", "drawing-board"] as const;

/** The three.js spike: each candidate mounts only when chosen, so the page itself stays light. */
export function ThreeSpike() {
  const [candidate, setCandidate] = useState<(typeof CANDIDATES)[number] | null>(null);
  return (
    <div data-dev="three-spike" className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {CANDIDATES.map((key) => (
          <Button
            key={key}
            variant={candidate === key ? "default" : "secondary"}
            onClick={() => setCandidate(key)}
          >
            {key}
          </Button>
        ))}
      </div>
      {candidate === "desk" && <DeskHero stacks={SAMPLE} />}
      {candidate === "board-room" && <BoardRoom />}
      {candidate === "gear-daily" && <GearDaily />}
      {candidate === "preview-raster" && <PreviewRaster />}
      {candidate === "preview-css3d" && <PreviewCss3d />}
      {candidate === "props" && <PropsCompare />}
      {candidate === "working-desk" && <WorkingDesk />}
      {candidate === "desk-study" && <DeskStudy />}
      {candidate === "drawing-board" && <DrawingBoard />}
    </div>
  );
}
