import "server-only";
import type { ReactNode } from "react";
import { PREVIEW } from "@/lib/og/card";
import { previewPng } from "@/lib/og/preview-png";
import { previews } from "@/puzzles/previews";

type PreviewRenderer = (props: { payload: never }) => ReactNode;

/** A type's `Preview` of a `load.ts` payload, rasterised for a card; null where the preview cannot be drawn without fetching an image. */
export function puzzlePreviewPng(typeKey: keyof typeof previews, payload: unknown) {
  const Preview = previews[typeKey] as PreviewRenderer;
  return previewPng(<Preview payload={payload as never} />, PREVIEW.width * 2, PREVIEW.height * 2);
}
