import "server-only";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { cacheLife, cacheTag } from "next/cache";
import { fillMetadataSegment } from "next/dist/lib/metadata/get-metadata-route";
import { puzzleSnippet, typeSnippet } from "@/config/site";
import { SNOWED_IN_DESCRIPTION, SNOWED_IN_TITLE } from "@/config/trail";
import { db } from "@/db";
import { getTypeCatalogue } from "@/lib/data/catalogue";
import { isListed } from "@/lib/data/puzzles";
import { puzzleCardAlt, typeCardAlt } from "@/utils/card-alt";
import { londonDate } from "@/utils/london-time";

const imageOf = (route: string, params: Record<string, string>, file = "opengraph-image") =>
  fillMetadataSegment(route, params, file, false);

async function puzzleCard(type: string, slug: string) {
  const puzzle = await db.query.puzzles.findFirst({
    where: { typeKey: type, slug, RAW: isListed },
    columns: { title: true },
    with: { type: { columns: { name: true, description: true } } },
  });
  if (!puzzle) return null;
  const { name, description } = puzzle.type;
  return {
    ...puzzleSnippet(puzzle.title, name, description),
    image: `${imageOf("/(app)/puzzles/[type]/[slug]", { type, slug })}/card`,
    alt: puzzleCardAlt(puzzle.title, name),
  };
}

async function typeCard(type: string) {
  const catalogue = await getTypeCatalogue(type, londonDate(new Date()));
  if (!catalogue) return null;
  return {
    ...typeSnippet(catalogue.type.name, catalogue.type.description),
    image: imageOf("/(app)/puzzles/[type]", { type }),
    alt: typeCardAlt,
  };
}

async function snowedInCard() {
  const alt = await readFile(path.join(process.cwd(), "src/app/(app)/snowed-in/opengraph-image.alt.txt"), "utf8");
  return {
    title: { absolute: SNOWED_IN_TITLE },
    description: SNOWED_IN_DESCRIPTION,
    image: imageOf("/(app)/snowed-in", {}, "opengraph-image.png"),
    alt: alt.trim(),
  };
}

/**
 * The title, description and card of the page a `/go` link leads to, by that page's path segments. Null for a
 * puzzle that is not listed (unreleased, hidden or in a locked drawer): the link keeps the site card and names
 * nothing. Undefined for segments that are no target.
 */
export async function getGoCard(segments: string[]) {
  "use cache";
  cacheTag("puzzles");
  const [first, type, slug, ...rest] = segments;
  const card =
    first === "snowed-in" && segments.length === 1
      ? await snowedInCard()
      : first !== "puzzles" || !type || rest.length > 0
        ? undefined
        : slug
          ? await puzzleCard(type, slug)
          : await typeCard(type);
  if (card) cacheLife("days");
  else cacheLife("unpublished");
  return card;
}
