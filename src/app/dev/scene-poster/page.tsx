import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "@/env";
import { PosterStage } from "./poster-stage";

export const metadata: Metadata = {
  title: "Scene posters",
  robots: { index: false },
};

/** Draws one holding poster for `pnpm tsx scripts/dev/make-scene-posters.mts` (`?scene=&route=&width=&height=&clear=`). Never in production. */
export default function ScenePosterPage() {
  if (env.VERCEL_ENV === "production") notFound();
  return <PosterStage />;
}
