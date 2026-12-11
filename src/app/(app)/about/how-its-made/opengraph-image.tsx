import { cacheLife } from "next/cache";
import { ogContentType, ogPng, ogSize, PREVIEW, pngResponse, PuzzleCard } from "@/lib/og/card";
import { previewPng } from "@/lib/og/preview-png";
import { Preview } from "@/puzzles/reverse-chess/preview";
import { payloadSchema } from "@/puzzles/reverse-chess/schema";
import { samplePayloads } from "@/puzzles/sample-payloads";

export const alt = "How it's made: a Reverse Chess position on an unofficial Ludwig fan site card";
export const size = ogSize;
export const contentType = ogContentType;

async function cardPng() {
  "use cache";
  cacheLife("max");
  const preview = previewPng(
    <Preview payload={payloadSchema.parse(samplePayloads["reverse-chess"])} />,
    PREVIEW.width * 2,
    PREVIEW.height * 2,
  );
  return ogPng(<PuzzleCard category="About" title="How it's made" preview={preview} seed="how-its-made" />);
}

export default async function Image() {
  return pngResponse(await cardPng());
}
