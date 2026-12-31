import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { env } from "@/env";
import { plans } from "@/puzzles/scene-difference/scenes/plans";
import { RenderStage } from "./render-stage";

export const metadata: Metadata = {
  title: "Scene renders",
  robots: { index: false },
};

/** Draws one viewpoint of one room for `pnpm scenes:render` (`?scene=&viewpoint=&version=`). Never in production. */
export default function SceneRenderPage({ searchParams }: PageProps<"/dev/scene-difference">) {
  if (env.VERCEL_ENV === "production") notFound();
  return (
    <Suspense>
      <Stage searchParams={searchParams} />
    </Suspense>
  );
}

async function Stage({ searchParams }: Pick<PageProps<"/dev/scene-difference">, "searchParams">) {
  const { scene } = await searchParams;
  return <RenderStage plan={typeof scene === "string" && Object.hasOwn(plans, scene) ? plans[scene] : undefined} />;
}
