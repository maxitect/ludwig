import type { ReactNode } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { getCatalogue, getTypeStaticParams } from "@/lib/data/catalogue";
import { getPuzzlePayload } from "@/lib/data/previews";
import { ogContentType, ogPng, ogSize, PREVIEW, pngResponse, TypeCard } from "@/lib/og/card";
import { previewPng } from "@/lib/og/preview-png";
import { previews } from "@/puzzles/previews";
import { getPuzzleModule, type PuzzleTypeKey } from "@/puzzles/registry";
import { samplePayloads } from "@/puzzles/sample-payloads";

export const alt = "A puzzle of this type, unsolved, on an unofficial Ludwig fan site card";
export const size = ogSize;
export const contentType = ogContentType;

export const generateStaticParams = getTypeStaticParams;

type PreviewRenderer = (props: { payload: never }) => ReactNode;

/** The type's representative puzzle in its starting state, read through `load.ts` only, so it can never show a solution. */
async function typePng(typeKey: string) {
  "use cache";
  cacheLife("days");
  cacheTag("puzzles");
  const type = (await getCatalogue())
    .flatMap(({ name: category, types }) => types.map((entry) => ({ ...entry, category })))
    .find(({ key }) => key === typeKey);
  if (!type) return null;
  const key = typeKey as PuzzleTypeKey;
  const payload = type.representativeId
    ? await getPuzzlePayload(key, type.representativeId)
    : getPuzzleModule(key).schema.payloadSchema.parse(samplePayloads[key]);
  const Preview = previews[key] as PreviewRenderer;
  const preview = Object.hasOwn(previews, key)
    ? previewPng(<Preview payload={payload as never} />, PREVIEW.width * 2, PREVIEW.height * 2)
    : null;
  return ogPng(<TypeCard category={type.category} name={type.name} preview={preview} />);
}

export default async function Image({ params }: { params: Promise<{ type: string }> }) {
  const png = await typePng((await params).type);
  if (!png) notFound();
  return pngResponse(png);
}
