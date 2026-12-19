import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PuzzleThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { env } from "@/env";
import { getCatalogue } from "@/lib/data/catalogue";
import { previews } from "@/puzzles/previews";
import { getPuzzleModule, registry, type PuzzleTypeKey } from "@/puzzles/registry";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { RasterProbe } from "./raster-probe";

export const metadata: Metadata = {
  title: "Preview rasters",
  robots: { index: false },
};

/**
 * One published puzzle of every registered type: its thumbnail as the page renders it, beside the same SVG put through
 * the 3D sheets' `rasterise`, for `e2e/preview-raster.spec.ts` to compare. A type with nothing listed draws its sample
 * payload. Never in production.
 */
export default async function PreviewRasterPage() {
  if (env.VERCEL_ENV === "production") notFound();
  const types = (await getCatalogue()).flatMap(({ types }) => types);
  return (
    <main className="flex flex-col gap-4 p-4">
      <RasterProbe />
      {(Object.keys(registry) as PuzzleTypeKey[]).map((key) => {
        const id = types.find((type) => type.key === key)?.representativeId ?? null;
        return (
          <section key={key} data-raster-type={key} className="flex items-start gap-4">
            {id ? <PuzzleThumbnail typeKey={key} puzzleId={id} className="w-64 sm:w-64" /> : <Sample typeKey={key} />}
            <div data-raster-out className="paper-sheet w-64 p-1" />
          </section>
        );
      })}
    </main>
  );
}

type PreviewRenderer = (props: { payload: unknown }) => ReactNode;

function Sample({ typeKey }: { typeKey: PuzzleTypeKey }) {
  const payload = getPuzzleModule(typeKey).schema.payloadSchema.parse(samplePayloads[typeKey]);
  const Preview = previews[typeKey] as PreviewRenderer;
  return (
    <div data-preview={`sample-${typeKey}`} className="paper-sheet aspect-4/3 w-64 shrink-0 p-1">
      <Preview payload={payload} />
    </div>
  );
}
