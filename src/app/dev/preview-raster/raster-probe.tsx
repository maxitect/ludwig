"use client";

import { useEffect, useState } from "react";
import { rasterise } from "@/components/three/rasterise";

/**
 * Once every thumbnail has streamed in, rasterises each one's `<svg>` at its own size and mounts the canvas beside it.
 * A conversion that throws leaves its message on the row (`data-raster-error`) instead.
 */
export function RasterProbe() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (cancelled) return;
      const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-raster-type]"));
      const svgs = rows.map((row) => row.querySelector<SVGSVGElement>("[data-preview] svg"));
      if (svgs.some((svg) => !svg)) {
        window.setTimeout(run, 100);
        return;
      }
      await document.fonts.ready;
      await Promise.all(
        rows.map(async (row, index) => {
          const svg = svgs[index];
          const out = row.querySelector<HTMLElement>("[data-raster-out]");
          if (!svg || !out) return;
          const box = svg.getBoundingClientRect();
          const paper = getComputedStyle(svg.closest("[data-preview]") ?? svg).backgroundColor;
          try {
            const { canvas } = await rasterise(svg, { width: Math.round(box.width), height: Math.round(box.height), embedFonts: true, paper });
            canvas.style.width = `${box.width}px`;
            canvas.style.height = `${box.height}px`;
            canvas.style.display = "block";
            out.replaceChildren(canvas);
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
  }, []);
  return <p data-raster-ready={done || undefined}>{done ? "Rasterised" : "Rasterising"}</p>;
}
