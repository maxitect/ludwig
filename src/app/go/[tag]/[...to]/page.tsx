import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GO_TAGS, isGoTag } from "@/config/go-tags";
import { getGoCard } from "@/lib/data/go-card";
import { ogContentType, ogSize } from "@/config/og";

/**
 * Where `/go/<tag>?to=<page>` is rewritten to (`src/config/go-rewrites.ts`), so the response names the page it
 * leads to for a crawler that runs no script. The visitor is forwarded exactly as by `/go/<tag>`.
 */
export { default } from "../page";

export const instant = false;

export function generateStaticParams() {
  return GO_TAGS.map((tag) => ({ tag, to: ["snowed-in"] }));
}

export async function generateMetadata({
  params,
}: PageProps<"/go/[tag]/[...to]">): Promise<Metadata> {
  const { tag, to } = await params;
  const card = isGoTag(tag) ? await getGoCard(to) : undefined;
  if (card === undefined) notFound();
  const robots = { index: false };
  if (!card) return { robots };
  const { title, description, image, alt } = card;
  return {
    title,
    description,
    robots,
    openGraph: {
      siteName: "Ludwig.",
      type: "website",
      locale: "en_GB",
      images: [{ url: image, alt, type: ogContentType, ...ogSize }],
    },
  };
}
