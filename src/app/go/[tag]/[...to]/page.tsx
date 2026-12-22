import type { Metadata } from "next";
import { targetMetadata } from "../target-metadata";

export { default } from "../page";

/** Rendered on request: with no `generateStaticParams` every target shares one cached shell, so made-up targets write no ISR entries. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/go/[tag]/[...to]">): Promise<Metadata> {
  const { tag, to } = await params;
  return targetMetadata(tag, to);
}
