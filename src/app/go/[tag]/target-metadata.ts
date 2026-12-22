import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isGoTag } from "@/config/go-tags";
import { ogContentType, ogSize } from "@/config/og";
import { getGoCard } from "@/lib/data/go-card";

/**
 * The metadata of a page `/go/<tag>?to=<page>` is rewritten to (`src/config/go-rewrites.ts`): that of the page it
 * leads to, for a crawler that runs no script.
 */
export async function targetMetadata(tag: string, to: string[]): Promise<Metadata> {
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
