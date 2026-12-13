import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { getPuzzleSummary } from "@/lib/data/catalogue";
import { getPuzzleLock } from "@/lib/data/desk-drawers";
import { getPuzzleForPlay } from "@/lib/data/puzzles";
import { ogContentType, ogPng, ogSize, pngResponse, PuzzleCard } from "@/lib/og/card";
import { puzzlePreviewPng } from "@/lib/og/puzzle-preview";
import { previews } from "@/puzzles/previews";

/** Room 12's own rendered still (Exhibit A, a PNG: the card renderer cannot decode WebP), the preview being a photograph the rasteriser cannot fetch. */
async function room12Still() {
  const png = await readFile(path.join(process.cwd(), "public/scene-difference/room-12/card-still.png"));
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** A card exists only for a published puzzle outside a locked drawer, so an unreleased daily or trail step has none, like its page. */
async function cardSummary(typeKey: string, slug: string) {
  const [summary, lock] = await Promise.all([getPuzzleSummary(typeKey, slug), getPuzzleLock(typeKey, slug)]);
  return summary && !lock ? summary : null;
}

export async function generateImageMetadata({ params }: { params: Promise<{ type: string; slug: string }> }) {
  const { type, slug } = await params;
  const summary = await cardSummary(type, slug);
  if (!summary) return [];
  return [
    {
      id: "card",
      size: ogSize,
      contentType: ogContentType,
      alt: `${summary.title}, a ${summary.typeName} puzzle, unsolved, on an unofficial Ludwig fan site card`,
    },
  ];
}

/** The puzzle in its starting state, read through `load.ts` only (`getPuzzleForPlay`), so it can never show a solution. */
async function puzzlePng(typeKey: string, slug: string) {
  "use cache";
  cacheTag("puzzles");
  const summary = await cardSummary(typeKey, slug);
  const play = summary && (await getPuzzleForPlay(typeKey, slug));
  if (!summary || !play) {
    cacheLife("unpublished");
    return null;
  }
  cacheLife("days");
  const preview =
    typeKey === "scene-difference" && slug === "room-12-3d"
      ? await room12Still()
      : Object.hasOwn(previews, typeKey)
      ? puzzlePreviewPng(typeKey as keyof typeof previews, play.payload)
      : null;
  return ogPng(
    <PuzzleCard
      category={summary.typeName}
      title={summary.title}
      difficulty={summary.difficulty}
      preview={preview}
      seed={`${typeKey}/${slug}`}
    />,
  );
}

export default async function Image({ params }: { params: Promise<{ type: string; slug: string }> }) {
  const { type, slug } = await params;
  const png = await puzzlePng(type, slug);
  if (!png) notFound();
  return pngResponse(png);
}
