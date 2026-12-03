import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { difficulties } from "../../src/puzzles/_shared/generate/pipeline";
import { keyMoves } from "../../src/puzzles/chess-problem/engine";
import { contentSchema } from "../../src/puzzles/chess-problem/schema";
import { verifyChessProblem } from "../../src/puzzles/chess-problem/verify";
import { addDays, daysSinceEpoch } from "../../src/utils/london-time";
import {
  convertRow,
  parseRow,
  type Converted,
} from "./lichess-mates";

/**
 * T209. Imports a year of authored chess-problem dailies from the Lichess puzzle database (CC0):
 *   tsx scripts/dev/import-lichess-mates.ts <lichess_db_puzzle.csv> --seed <text> --from <date> [--days 365] [--out <dir>]
 * The CSV is `zstd -d lichess_db_puzzle.csv.zst`, kept outside the repo.
 */

const MIN_POPULARITY = 90;
const MIN_PLAYS = 2000;
const BANDS = difficulties.length;

const usage =
  "usage: tsx scripts/dev/import-lichess-mates.ts <puzzles.csv> --seed <text> --from <date> [--days 365] [--out <dir>]";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    seed: { type: "string" },
    from: { type: "string" },
    days: { type: "string", default: "365" },
    out: { type: "string", default: "content/chess-problem" },
  },
});
const [csv] = positionals;
if (!csv || !values.seed || !values.from) throw new Error(usage);
const { seed, from, out } = values;
const days = Number(values.days);

const rank = (id: string) =>
  createHash("sha256").update(`${seed}:${id}`).digest("hex");

/** Mate in 1 for the easiest dates, mixed on difficulty 2, mate in 2 above that. */
function mateInFor(difficulty: number, index: number): 1 | 2 {
  if (difficulty === 1) return 1;
  if (difficulty === 2) return index % 2 === 0 ? 1 : 2;
  return 2;
}

async function readPool() {
  const pool: Converted[] = [];
  const lines = createInterface({ input: createReadStream(csv) });
  let header = true;
  for await (const line of lines) {
    if (header) {
      header = false;
      continue;
    }
    const row = parseRow(line);
    if (row.popularity < MIN_POPULARITY || row.plays < MIN_PLAYS) continue;
    const converted = convertRow(row);
    if (converted) pool.push(converted);
  }
  return pool;
}

/** The pool of one mate length split into `BANDS` equal-sized rating bands, easiest first, each in seeded order. */
function bandsOf(pool: Converted[], mateIn: 1 | 2) {
  const sorted = pool
    .filter((candidate) => candidate.mateIn === mateIn)
    .toSorted((a, b) => a.rating - b.rating || a.id.localeCompare(b.id));
  return Array.from({ length: BANDS }, (_, band) =>
    sorted
      .slice(
        Math.floor((band * sorted.length) / BANDS),
        Math.floor(((band + 1) * sorted.length) / BANDS),
      )
      .toSorted((a, b) => rank(a.id).localeCompare(rank(b.id))),
  );
}

/** The key move when the position passes this type's own verification and matches Lichess's solution. */
function accepted(candidate: Converted) {
  try {
    const content = contentSchema.parse({
      mateIn: candidate.mateIn,
      fen: candidate.fen,
    });
    verifyChessProblem(content);
  } catch {
    return false;
  }
  const [key] = keyMoves(candidate.fen, candidate.mateIn);
  return `${key.from}${key.to}${key.promotion ?? ""}` === candidate.key;
}

const file = (date: string, difficulty: number, picked: Converted) => `import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "${slug(picked)}",
  title: "Daily ${date}",
  difficulty: ${difficulty},
  sourceNote: "Lichess puzzle ${picked.id}",
  daily: "${date}",
} satisfies ContentMeta;

export const content = {
  mateIn: ${picked.mateIn},
  fen: "${picked.fen}",
} satisfies ContentFile;
`;

const slug = (picked: Converted) => `lichess-${picked.id.toLowerCase()}`;

async function main() {
  const pool = await readPool();
  const bands = { 1: bandsOf(pool, 1), 2: bandsOf(pool, 2) };
  const next = { 1: bands[1].map(() => 0), 2: bands[2].map(() => 0) };
  const games = new Set<string>();
  const slugs = new Set<string>();
  const tally = new Map<string, number>();

  mkdirSync(out!, { recursive: true });
  for (let index = 0; index < days; index++) {
    const date = addDays(from!, index);
    const difficulty = difficulties[daysSinceEpoch(date) % BANDS];
    const mateIn = mateInFor(difficulty, index);
    const band = bands[mateIn][difficulty - 1];
    let picked: Converted | undefined;
    while (!picked && next[mateIn][difficulty - 1] < band.length) {
      const candidate = band[next[mateIn][difficulty - 1]++];
      if (games.has(candidate.gameId) || slugs.has(slug(candidate))) continue;
      if (accepted(candidate)) picked = candidate;
    }
    if (!picked) throw new Error(`no candidate for ${date}`);
    games.add(picked.gameId);
    slugs.add(slug(picked));
    const key = `mate in ${mateIn}, difficulty ${difficulty}`;
    tally.set(key, (tally.get(key) ?? 0) + 1);
    writeFileSync(
      path.join(out!, `${slug(picked)}.ts`),
      file(date, difficulty, picked),
    );
  }

  console.log(`pool ${pool.length} candidates; wrote ${days} files to ${out}`);
  for (const [key, count] of [...tally].toSorted()) {
    console.log(`${key}: ${count}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
