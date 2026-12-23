import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PuzzleThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { env } from "@/env";
import { getCatalogue } from "@/lib/data/catalogue";
import { getShellDay } from "@/lib/data/london-day";
import { previews } from "@/puzzles/previews";
import { getPuzzleModule, registry, type PuzzleTypeKey } from "@/puzzles/registry";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { RasterProbe } from "./raster-probe";

export const metadata: Metadata = {
  title: "Preview rasters",
  robots: { index: false },
};

/**
 * One published puzzle of every registered type: its large thumbnail as the app shows it (a small one may be a closer crop), beside the art of the held sheet the
 * 3D Desk draws of it, for `e2e/preview-raster-mobile.spec.ts` to compare. As on the Desk, the sheets are drawn from
 * thumbnails in a `hidden` container, which come first in the document so that `drawSheet` finds those. A type with
 * nothing listed draws its sample payload, and its row says so. Never in production.
 */
export default async function PreviewRasterPage() {
  if (env.VERCEL_ENV === "production") notFound();
  const types = (await getCatalogue(await getShellDay())).flatMap(({ types }) => types);
  const rows = (Object.keys(registry) as PuzzleTypeKey[]).map((key) => {
    const puzzleId = types.find((type) => type.key === key)?.representativeId ?? null;
    return { key, puzzleId, id: puzzleId ?? `sample-${key}` };
  });
  return (
    <main className="flex flex-col gap-4 p-4">
      <div hidden data-raster-source>
        {rows.map((row) => (
          <Thumbnail key={row.key} typeKey={row.key} puzzleId={row.puzzleId} id={row.id} large />
        ))}
      </div>
      <RasterProbe
        sheets={rows.map(({ key, id }) => ({ id, href: "", title: key, typeName: key, difficulty: 3, solved: false }))}
      />
      {rows.map((row) => (
        <section key={row.key} data-raster-type={row.key} data-raster-sample={row.puzzleId === null || undefined} className="flex flex-col gap-1">
          <div data-raster-page>
            <Thumbnail typeKey={row.key} puzzleId={row.puzzleId} id={row.id} large />
          </div>
          <div data-raster-out />
        </section>
      ))}
    </main>
  );
}

type PreviewRenderer = (props: { payload: unknown; large?: boolean }) => ReactNode;

function Thumbnail({ typeKey, puzzleId, id, large }: { typeKey: PuzzleTypeKey; puzzleId: string | null; id: string; large?: boolean }) {
  const frame = "aspect-auto size-full border-0! p-0 shadow-none! sm:w-full";
  if (puzzleId) return <PuzzleThumbnail typeKey={typeKey} puzzleId={puzzleId} large={large} className={frame} />;
  const payload = getPuzzleModule(typeKey).schema.payloadSchema.parse(samplePayloads[typeKey]);
  const Preview = previews[typeKey] as PreviewRenderer;
  return (
    <div data-preview={id} className={`paper-sheet ${frame}`}>
      <Preview payload={payload} large={large} />
    </div>
  );
}
