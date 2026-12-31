import { and, eq } from "drizzle-orm";
import { db } from "../../src/db";
import { puzzles } from "../../src/db/schema";
import { upsertPuzzle } from "../../src/lib/data/puzzle-upsert";
import { registry } from "../../src/puzzles/registry";
import { content, meta } from "../../src/puzzles/reverse-chess/fixtures/content/reverse-chess/dev-two-knights";

const TYPE = "reverse-chess";
const [slug, action] = process.argv.slice(2);

async function main() {
  if (action === "remove") {
    await db.delete(puzzles).where(and(eq(puzzles.typeKey, TYPE), eq(puzzles.slug, slug)));
    return;
  }
  const { title, difficulty, publishedAt } = meta;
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
