import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "@/env";
import { RenderStage } from "./render-stage";

export const metadata: Metadata = {
  title: "Scene renders",
  robots: { index: false },
};

/** Draws one viewpoint of one room for `pnpm scenes:render` (`?scene=&viewpoint=&version=`). Never in production. */
export default function SceneRenderPage() {
  if (env.VERCEL_ENV === "production") notFound();
  return <RenderStage />;
}
