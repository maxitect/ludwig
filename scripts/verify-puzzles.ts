import { isDeepStrictEqual } from "node:util";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { eq, isNotNull, max } from "drizzle-orm";
import { db } from "../src/db";
import { dailyPuzzles, gearDaily, gearPuzzles, puzzles } from "../src/db/schema";
import { load } from "../src/puzzles/gears/load";
import { loadSolution } from "../src/puzzles/gears/load-solution";
import { verifyStored } from "../src/puzzles/gears/verify-stored";
import { type Provenance, regenerate } from "../src/puzzles/generators";
import { dailySlug } from "../src/lib/data/daily-puzzles";
import { type PuzzleRegistry, registry as appRegistry } from "../src/puzzles/registry";
import { addDays, londonDate, londonMidnight } from "../src/utils/london-time";
import { contentSchema as pictogramContent } from "../src/puzzles/pictogram-cipher/schema";
import { otherReadingWarnings } from "../src/puzzles/pictogram-cipher/verify";
import { readDictionaryFile } from "../src/puzzles/word-ladder/dictionary";
import { reportWordAudit } from "./audit-words";
import { dailyTypes } from "../src/config/daily-types";
import { types as lookupTypes } from "../content/lookups";
import { weekly } from "../content/weekly";
import { deskFailures, loadDeskContent, verifyDesk } from "./seed-desk";
import { contentSchema as anagramContent } from "../src/puzzles/anagram/schema";
import { verifyAnagramSet } from "../src/puzzles/anagram/verify-set";
import { contentSchema as crosswordContent } from "../src/puzzles/crossword/schema";
import { gridWords } from "../src/puzzles/crossword/standards";
import { verifyCrosswordSet } from "../src/puzzles/crossword/verify-set";
import {
  type ContentFailure,
  type ContentFile,
  loadContentFiles,
  resolveCliOptions,
} from "./content-files";

const MANUAL_REVIEW: Readonly<
  Record<string, { reminder: string; settled?(content: unknown): boolean }>
> = {
  "reverse-chess": {
    reminder:
      "manual legality review required (reachability from the start position is not computed)",
    // Proof steps pass only with a game replayed from the start position, so there is nothing to review.
    settled: (content) => typeof content === "object" && content !== null && "proofSteps" in content,
  },
};

/** A generated file must equal what its recorded generator, version, seed and difficulty produce now. */
function verifyRegeneration(
  generated: Provenance,
  difficulty: number,
  content: unknown,
) {
  const { content: regenerated } = regenerate(generated, difficulty);
  if (!isDeepStrictEqual(regenerated, content)) {
    throw new Error(
      `regeneration mismatch: content differs from ${generated.generator} v${generated.version}, seed "${generated.seed}", difficulty ${difficulty}`,
    );
  }
}

/** Two files of one type cannot share a `daily` date, and a type with a generator takes no authored dailies. */
function dailyConflicts(files: ContentFile[]): ContentFailure[] {
  const dated = files.filter(({ meta }) => meta.daily !== undefined);
  const failures: ContentFailure[] = dated
    .filter(({ typeKey }) => dailyTypes.includes(typeKey))
    .map(({ typeKey, slug, file }) => ({
      typeKey,
      slug,
      file,
      error: `daily: ${typeKey} has a generator, so its dailies come from puzzles:top-up-dailies, not a content file`,
    }));
  for (const group of Map.groupBy(
    dated,
    ({ typeKey, meta }) => `${typeKey} ${meta.daily}`,
  ).values()) {
    if (group.length < 2) continue;
    for (const { typeKey, slug, file, meta } of group) {
      const others = group.filter((other) => other.slug !== slug).map((other) => other.slug);
      failures.push({
        typeKey,
        slug,
        file,
        error: `daily: ${meta.daily} is also the daily of ${others.join(", ")}`,
      });
    }
  }
  return failures;
}

/**
 * Set-wide anagram rules. `secondSolutions` lists every answer that has another spelling, with its
 * hint; `unchecked` lists the answers too long for the dictionary to rule one out.
 */
export function verifyAnagrams(files: ContentFile[], contentDir: string) {
  const wordsFile = path.join(contentDir, "words.txt");
  const dictionary = existsSync(wordsFile)
    ? readFileSync(wordsFile, "utf8").split("\n").filter(Boolean)
    : [];
  const anagrams = files.filter(({ typeKey }) => typeKey === "anagram");
  const crosswords = files.flatMap(({ typeKey, meta, content }) =>
    typeKey === "crossword" && meta.daily
      ? [
          {
            daily: meta.daily,
            words: gridWords(crosswordContent.pick({ cells: true }).parse(content).cells),
          },
        ]
      : [],
  );
  const { failures, secondSolutions, unchecked } = verifyAnagramSet(
    anagrams.map(({ slug, meta, content }) => ({
      slug,
      daily: meta.daily,
      title: meta.title,
      content: anagramContent.parse(content),
    })),
    { dictionary, crosswords },
  );
  return {
    secondSolutions,
    unchecked,
    failures: anagrams.flatMap(({ typeKey, slug, file }) =>
      failures.has(slug) ? [{ typeKey, slug, file, error: failures.get(slug) ?? "" }] : [],
    ),
  };
}

/** Set-wide crossword rules: no repeated clue or title, a daily's title leaks no entry, a daily Mini keeps to `crossword-words.txt`. */
export function verifyCrosswords(files: ContentFile[], contentDir: string) {
  const listFile = path.join(contentDir, "crossword-words.txt");
  const allowList = existsSync(listFile)
    ? readFileSync(listFile, "utf8")
        .split("\n")
        .filter((line) => line && !line.startsWith("#"))
        .map((line) => line.split(" ")[0].toUpperCase())
    : [];
  const crosswords = files.filter(({ typeKey }) => typeKey === "crossword");
  const failures = verifyCrosswordSet(
    crosswords.map(({ slug, meta, content }) => ({
      slug,
      daily: meta.daily,
      title: meta.title,
      content: crosswordContent.parse(content),
    })),
    { allowList },
  );
  return crosswords.flatMap(({ typeKey, slug, file }) =>
    failures.has(slug)
      ? [{ typeKey, slug, file, error: (failures.get(slug) ?? []).join("; ") }]
      : [],
  );
}

/** A dated pictogram cipher has one reading only: a second reading of any word fails it. */
export function verifyDailyPictograms(files: ContentFile[], contentDir: string) {
  const dated = files.filter(({ typeKey, meta }) => typeKey === "pictogram-cipher" && meta.daily);
  if (!dated.length) return [];
  const dictionary = new Set(readDictionaryFile(path.join(contentDir, "words.txt")));
  return dated.flatMap(({ typeKey, slug, file, content }) => {
    const readings = otherReadingWarnings(pictogramContent.parse(content), dictionary);
    return readings.length ? [{ typeKey, slug, file, error: readings.join("; ") }] : [];
  });
}

/** Parses every content file with its `contentSchema`, then runs the module's `verify` hook. */
export async function verifyPuzzles(
  registry: PuzzleRegistry,
  contentDir: string,
) {
  const { files, failures } = await loadContentFiles(registry, contentDir);
  const all: ContentFailure[] = [...failures];
  const durations = new Map<string, number>();
  all.push(...dailyConflicts(files));
  const deskContent = await loadDeskContent(contentDir);
  all.push(
    ...deskFailures(deskContent.file, [
      ...deskContent.failures,
      ...verifyDesk(deskContent.desk, files, lookupTypes.map(({ key }) => key), weekly),
    ]),
  );
  all.push(...verifyAnagrams(files, contentDir).failures);
  all.push(...verifyCrosswords(files, contentDir));
  all.push(...verifyDailyPictograms(files, contentDir));
  for (const {
    typeKey,
    slug,
    file,
    meta,
    reviewNote,
    workings,
    content,
    generated,
  } of files) {
    const started = performance.now();
    try {
      if (generated) verifyRegeneration(generated, meta.difficulty, content);
      await registry[typeKey].verify?.(content, {
        reviewNote,
        workings,
        placement: meta,
        find: (otherType, otherSlug) =>
          files.find((f) => f.typeKey === otherType && f.slug === otherSlug)?.meta,
      });
      durations.set(`${typeKey}/${slug}`, Math.round(performance.now() - started));
    } catch (error) {
      all.push({
        typeKey,
        slug,
        file,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  const deskFile = existsSync(deskContent.file) ? 1 : 0;
  return { checked: files.length + failures.length + deskFile, failures: all, durations };
}

/** Re-solves every generated daily diagram stored in the DB and compares it with its stored solution. */
export async function verifyGeneratedRows() {
  const rows = await db
    .select({
      id: puzzles.id,
      slug: puzzles.slug,
      date: gearDaily.date,
      generatorSeed: gearPuzzles.generatorSeed,
    })
    .from(gearDaily)
    .innerJoin(puzzles, eq(puzzles.id, gearDaily.puzzleId))
    .innerJoin(gearPuzzles, eq(gearPuzzles.puzzleId, gearDaily.puzzleId))
    .orderBy(gearDaily.date);

  const failures: { slug: string; error: string }[] = [];
  for (const { id, slug, date, generatorSeed } of rows) {
    try {
      if (generatorSeed !== date) {
        throw new Error(`generator_seed "${generatorSeed}" differs from the date ${date}`);
      }
      verifyStored(await load(id), await loadSolution(id));
      console.log(`gears/${slug}: unique (re-solved from the database)`);
    } catch (error) {
      failures.push({
        slug,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { checked: rows.length, failures };
}

const canonical = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(canonical).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.entries(value)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, entry]) => [key, canonical(entry)]),
        )
      : value;

/**
 * Regenerates every daily puzzle in the DB from its stored generator version and date, re-solves
 * the result, and compares it with what the DB serves.
 */
export async function verifyDailyRows() {
  const rows = await db
    .select({
      slug: puzzles.slug,
      id: puzzles.id,
      difficulty: puzzles.difficulty,
      publishedAt: puzzles.publishedAt,
      typeKey: dailyPuzzles.typeKey,
      date: dailyPuzzles.date,
      version: dailyPuzzles.generatorVersion,
    })
    .from(dailyPuzzles)
    .innerJoin(puzzles, eq(puzzles.id, dailyPuzzles.puzzleId))
    .where(isNotNull(dailyPuzzles.generatorVersion))
    .orderBy(dailyPuzzles.typeKey, dailyPuzzles.date);

  const failures: { typeKey: string; slug: string; error: string }[] = [];
  for (const { slug, id, difficulty, publishedAt, typeKey, date, version } of rows) {
    if (version === null) continue;
    try {
      if (slug !== dailySlug(typeKey, date)) {
        throw new Error(`slug "${slug}" does not match ${typeKey} on ${date}`);
      }
      if (publishedAt?.getTime() !== londonMidnight(date).getTime()) {
        throw new Error(`published_at is not the start of ${date} in London`);
      }
      const puzzleType = appRegistry[typeKey];
      const { content } = regenerate(
        { generator: typeKey, version, seed: date },
        difficulty,
      );
      const parsed = puzzleType.schema.contentSchema.parse(content);
      await puzzleType.verify?.(parsed, {});
      const stored = await puzzleType.load(id);
      const expected = puzzleType.payloadFromContent?.(parsed) ?? content;
      if (
        !isDeepStrictEqual(
          canonical(stored),
          canonical(puzzleType.schema.payloadSchema.parse(expected)),
        )
      ) {
        throw new Error(
          `stored puzzle differs from ${typeKey} v${version}, seed "${date}", difficulty ${difficulty}`,
        );
      }
    } catch (error) {
      failures.push({
        typeKey,
        slug,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { checked: rows.length, failures };
}

export const MIN_DAILY_WINDOW_DAYS = 180;

/**
 * Fails each daily table that has rows but whose latest date is under `MIN_DAILY_WINDOW_DAYS` ahead
 * of `today`. A table with no rows is skipped, because CI's database has no dailies.
 */
export async function verifyDailyWindow(today = londonDate(new Date())) {
  const grid = await db
    .select({ key: dailyPuzzles.typeKey, latest: max(dailyPuzzles.date) })
    .from(dailyPuzzles)
    .where(isNotNull(dailyPuzzles.generatorVersion))
    .groupBy(dailyPuzzles.typeKey);
  const [gears] = await db.select({ latest: max(gearDaily.date) }).from(gearDaily);
  const required = addDays(today, MIN_DAILY_WINDOW_DAYS);
  const failures = [...grid, { key: "gears", latest: gears.latest }]
    .filter(({ latest }) => latest !== null && latest < required)
    .map(
      ({ key, latest }) =>
        `${key}: latest daily is ${latest}, needs at least ${required} (${MIN_DAILY_WINDOW_DAYS} days ahead); run pnpm puzzles:top-up-dailies`,
    );
  return { failures };
}

async function main() {
  const { registry, contentDir } = await resolveCliOptions(process.argv.slice(2));
  const { checked, failures, durations } = await verifyPuzzles(
    registry,
    contentDir,
  );
  for (const failure of failures) {
    console.error(
      `FAIL ${failure.typeKey}/${failure.slug} (${path.relative(process.cwd(), failure.file)}): ${failure.error}`,
    );
  }
  const { files } = await loadContentFiles(registry, contentDir);
  const anagrams = verifyAnagrams(files, contentDir);
  for (const { typeKey, slug, content } of files) {
    const review = MANUAL_REVIEW[typeKey];
    if (review && !review.settled?.(content)) {
      const ms = durations.get(`${typeKey}/${slug}`);
      console.log(`${typeKey}/${slug}: ${review.reminder}${ms === undefined ? "" : ` (verified in ${ms} ms)`}`);
    }
  }
  console.log(`puzzles:verify: ${anagrams.secondSolutions.length} anagrams with a second spelling`);
  for (const { slug, answer, others, hint, excused } of anagrams.secondSolutions) {
    console.log(`  anagram/${slug}: ${answer} also spells ${others.join(", ")} (${excused ? "excused" : "NOT excused"}): ${hint}`);
  }
  if (anagrams.unchecked.length) {
    console.log(
      `puzzles:verify: ${anagrams.unchecked.length} anagram answers are longer than any word of words.txt, so no second spelling can be ruled out for them: ${anagrams.unchecked.join(", ")}`,
    );
  }
  const dictionary = new Set(readDictionaryFile(path.join(contentDir, "words.txt")));
  const readingWarnings = files
    .filter(({ typeKey, meta }) => typeKey === "pictogram-cipher" && !meta.daily)
    .flatMap(({ slug, content }) =>
      otherReadingWarnings(pictogramContent.parse(content), dictionary).map(
        (warning) => `  pictogram-cipher/${slug}: ${warning}`,
      ),
    );
  console.log(`puzzles:verify: ${readingWarnings.length} pictogram words with another reading (advisory)`);
  readingWarnings.forEach((warning) => console.log(warning));
  console.log(`puzzles:verify: ${checked - new Set(failures.map(({ file }) => file)).size}/${checked} files ok`);

  const generated = await verifyGeneratedRows();
  for (const failure of generated.failures) {
    console.error(`FAIL gears/${failure.slug} (database): ${failure.error}`);
  }
  console.log(
    `puzzles:verify: ${generated.checked - generated.failures.length}/${generated.checked} generated rows unique`,
  );

  const daily = await verifyDailyRows();
  for (const failure of daily.failures) {
    console.error(`FAIL ${failure.typeKey}/${failure.slug} (database): ${failure.error}`);
  }
  console.log(
    `puzzles:verify: ${daily.checked - daily.failures.length}/${daily.checked} daily rows regenerate and are unique`,
  );
  const window = await verifyDailyWindow();
  for (const failure of window.failures) {
    console.error(`FAIL daily window: ${failure}`);
  }
  console.log(
    `puzzles:verify: daily window ${window.failures.length ? "too short" : "ok"}`,
  );
  const sharedFill = reportWordAudit(files);
  process.exitCode =
    failures.length ||
    generated.failures.length ||
    daily.failures.length ||
    window.failures.length ||
    sharedFill
      ? 1
      : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
