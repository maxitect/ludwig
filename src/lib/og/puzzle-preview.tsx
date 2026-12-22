import "server-only";
import type { ReactNode } from "react";
import { PREVIEW } from "@/lib/og/card";
import { previewPng } from "@/lib/og/preview-png";
import { previews } from "@/puzzles/previews";

type PreviewRenderer = (props: { payload: never; large?: boolean }) => ReactNode;

/** A type's `Preview` of a `load.ts` payload, rasterised for a card. */
export function puzzlePreviewPng(typeKey: keyof typeof previews, payload: unknown) {
  const Preview = previews[typeKey] as PreviewRenderer;
  return previewPng(<Preview payload={payload as never} large />, PREVIEW.width * 2, PREVIEW.height * 2);
}
