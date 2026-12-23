import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { getCatalogue, getTypeStaticParams } from "@/lib/data/catalogue";
import { getPuzzlePayload } from "@/lib/data/previews";
import { ogContentType, ogPng, ogSize, pngResponse, PuzzleCard } from "@/lib/og/card";
import { puzzlePreviewPng } from "@/lib/og/puzzle-preview";
import { previews } from "@/puzzles/previews";
import { getPuzzleModule, type PuzzleTypeKey } from "@/puzzles/registry";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { typeCardAlt } from "@/utils/card-alt";
import { londonDate } from "@/utils/london-time";

export const alt = typeCardAlt;
export const size = ogSize;
export const contentType = ogContentType;

export const generateStaticParams = getTypeStaticParams;

/** The type's representative puzzle in its starting state, read through `load.ts` only, so it can never show a solution. */
async function typePng(typeKey: string) {
  "use cache";
  cacheLife("days");
  cacheTag("puzzles");
  const type = (await getCatalogue(londonDate(new Date())))
    .flatMap(({ name: category, types }) => types.map((entry) => ({ ...entry, category })))
    .find(({ key }) => key === typeKey);
  if (!type) return null;
  const key = typeKey as PuzzleTypeKey;
  const payload = type.representativeId
    ? await getPuzzlePayload(key, type.representativeId)
    : getPuzzleModule(key).schema.payloadSchema.parse(samplePayloads[key]);
  const preview = Object.hasOwn(previews, key) ? puzzlePreviewPng(key, payload) : null;
  return ogPng(<PuzzleCard category={type.category} title={type.name} preview={preview} seed={typeKey} />);
}

export default async function Image({ params }: { params: Promise<{ type: string }> }) {
  const png = await typePng((await params).type);
  if (!png) notFound();
  return pngResponse(png);
}
