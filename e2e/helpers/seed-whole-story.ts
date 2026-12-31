import { and, eq } from "drizzle-orm";
import { db } from "../../src/db";
import { puzzles } from "../../src/db/schema";
import { upsertPuzzle } from "../../src/lib/data/puzzle-upsert";
import { registry } from "../../src/puzzles/registry";
import * as lastOrders from "../../content/reverse-chess/last-orders";
import * as twoKnights from "../../src/puzzles/reverse-chess/fixtures/content/reverse-chess/dev-two-knights";

const TYPE = "reverse-chess";
const SOURCES = { "dev-two-knights": twoKnights, "last-orders": lastOrders };
const [slug, action, source = "dev-two-knights"] = process.argv.slice(2);

async function main() {
  if (action === "remove") {
    await db.delete(puzzles).where(and(eq(puzzles.typeKey, TYPE), eq(puzzles.slug, slug)));
    return;
  }
  const { content, meta } = SOURCES[source as keyof typeof SOURCES];
  const { title, difficulty } = meta;
  // Published in the past whatever the file says, so a puzzle still to be released can be solved.
  const publishedAt = new Date("2026-01-05T00:00:00Z");
  await upsertPuzzle(db, registry, {
    typeKey: TYPE,
    meta: { slug, title, difficulty, publishedAt },
    content: registry[TYPE].schema.contentSchema.parse(content),
  });
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
