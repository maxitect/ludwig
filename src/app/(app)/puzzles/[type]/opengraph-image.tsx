import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { getTypeCard, getTypeStaticParams, type TypeCard } from "@/lib/data/catalogue";
import { getPuzzlePayload } from "@/lib/data/previews";
import { ogContentType, ogPng, ogSize, pngResponse, PuzzleCard } from "@/lib/og/card";
import { puzzlePreviewPng } from "@/lib/og/puzzle-preview";
import { previews } from "@/puzzles/previews";
import { getPuzzleModule, type PuzzleTypeKey } from "@/puzzles/registry";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { typeCardAlt } from "@/utils/card-alt";

export const alt = typeCardAlt;
export const size = ogSize;
export const contentType = ogContentType;

export const generateStaticParams = getTypeStaticParams;

/** The type's representative puzzle in its starting state, read through `load.ts` only, so it can never show a solution. Kept for as long as the same puzzle stands for the type. */
async function typePng(typeKey: string, { category, name, representativeId }: TypeCard) {
  "use cache";
  cacheLife("max");
  cacheTag("puzzles");
  const key = typeKey as PuzzleTypeKey;
  const payload = representativeId
    ? await getPuzzlePayload(key, representativeId)
    : getPuzzleModule(key).schema.payloadSchema.parse(samplePayloads[key]);
  const preview = Object.hasOwn(previews, key) ? puzzlePreviewPng(key, payload) : null;
  return ogPng(<PuzzleCard category={category} title={name} preview={preview} seed={typeKey} />);
}

export default async function Image({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const subject = await getTypeCard(type);
  if (!subject) notFound();
  return pngResponse(await typePng(type, subject));
}
