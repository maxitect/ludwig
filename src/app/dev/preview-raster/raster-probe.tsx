"use client";

import { useEffect, useState } from "react";
import type { Sheet } from "@/components/desk/desk-scene/model";
import { artBox, drawSheet, readFaces, TITLE } from "@/components/desk/desk-scene/sheet-art";
import { readPalette } from "@/components/three/palette";

/** The held sheet's texture scale on the easel and, below 1.5 dpr, on the desk. */
const SCALE = 4;

/**
 * Once every hidden thumbnail has streamed in, draws each type's held sheet with the Desk's own `drawSheet` and mounts
 * its art under the type's visible thumbnail, both in the same box. A sheet that throws leaves its message on the row
 * (`data-raster-error`) instead.
 */
export function RasterProbe({ sheets }: { sheets: Sheet[] }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const box = artBox(TITLE.held);
    const size = (node: HTMLElement) => {
      node.style.width = `${box.width}px`;
      node.style.height = `${box.height}px`;
    };
    const run = async () => {
      if (cancelled) return;
      const sources = document.querySelectorAll("[data-raster-source] [data-preview]");
      if (Array.from(sources).some((source) => !source.querySelector("svg"))) {
        window.setTimeout(run, 100);
        return;
      }
      const [palette, faces] = [readPalette(), readFaces()];
      await Promise.all(
        Array.from(document.querySelectorAll<HTMLElement>("[data-raster-type]"), async (row, index) => {
          size(row.querySelector<HTMLElement>("[data-raster-page]")!);
          try {
            const sheet = await drawSheet(sheets[index], palette, faces, { scale: SCALE, weight: 1, title: TITLE.held });
            const art = document.createElement("canvas");
            art.width = box.width * SCALE;
            art.height = box.height * SCALE;
            art.getContext("2d")!.drawImage(sheet, -box.x * SCALE, -box.y * SCALE);
            art.style.display = "block";
            size(art);
            row.querySelector("[data-raster-out]")!.replaceChildren(art);
          } catch (error) {
            row.setAttribute("data-raster-error", String(error));
          }
        }),
      );
      if (!cancelled) setDone(true);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [sheets]);
  return <p data-raster-ready={done || undefined}>{done ? "Rasterised" : "Rasterising"}</p>;
}
