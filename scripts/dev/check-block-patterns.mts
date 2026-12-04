import path from "node:path";
import { loadContentFiles } from "../content-files";
import { contentSchema } from "../../src/puzzles/crossword/schema";
import { registry } from "../../src/puzzles/registry";
import { addDays } from "../../src/utils/london-time";

const WINDOW_DAYS = 14;
const { files } = await loadContentFiles(registry, path.resolve("content"));
const dailies = files
  .filter(({ typeKey, meta }) => typeKey === "crossword" && meta.daily)
  .map(({ meta, content }) => ({
    slug: meta.slug,
    daily: meta.daily ?? "",
    pattern: contentSchema
      .parse(content)
      .cells.map(({ row, col }) => `${row},${col}`)
      .sort()
      .join(";"),
  }))
  .sort((a, b) => a.daily.localeCompare(b.daily));

let violations = 0;
for (const [index, a] of dailies.entries()) {
  for (const b of dailies.slice(index + 1)) {
    if (b.daily > addDays(a.daily, WINDOW_DAYS)) break;
    if (a.pattern === b.pattern) {
      violations++;
      console.log(`${a.slug} (${a.daily}) and ${b.slug} (${b.daily}) share a block pattern`);
    }
  }
}
console.log(`check-block-patterns: ${dailies.length} dailies, ${violations} violations`);
process.exit(violations ? 1 : 0);
