import { and, eq } from "drizzle-orm";
import { db } from "../../src/db";
import { puzzles } from "../../src/db/schema";
import { upsertPuzzle } from "../../src/lib/data/puzzle-upsert";
import { registry } from "../../src/puzzles/registry";
import { addDays, londonDate } from "../../src/utils/london-time";
import { content } from "../../content/crossword/fresh-ink";

const [slug, offset] = process.argv.slice(2);

async function main() {
  if (offset === "remove") {
    await db
      .delete(puzzles)
      .where(and(eq(puzzles.typeKey, "crossword"), eq(puzzles.slug, slug)));
    return;
  }
  await upsertPuzzle(db, registry, {
    typeKey: "crossword",
    meta: {
      slug,
      title: `E2E ${slug}`,
      difficulty: 1,
      daily: addDays(londonDate(new Date()), Number(offset)),
    },
    content,
  });
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
