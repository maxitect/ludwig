import path from "node:path";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { and, count, eq, inArray, isNotNull, isNull, notExists, notInArray, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { DatabaseError, Pool } from "pg";
import * as defaultLookups from "../content/lookups";
import { bookTexts as defaultBookTexts } from "../content/book-texts";
import { weekly } from "../content/weekly";
import type { db as appDb } from "../src/db";
import { londonMidnight } from "../src/utils/london-time";
import { verifyFullSsl } from "../src/utils/verify-full-ssl";
import { relations } from "../src/db/relations";
import { attempts } from "../src/db/schema/progress";
import {
  dailyPuzzles,
  puzzleCategories,
  puzzleTypes,
  puzzles,
  volumes,
} from "../src/db/schema/core";
import { upsertEventKinds } from "../src/lib/data/analytics";
import { upsertCronJobs } from "../src/lib/data/cron-runs";
import { upsertFeedbackReasons } from "../src/lib/data/feedback";
import { upsertWebDimensions } from "../src/lib/data/web-analytics";
import { upsertPuzzle } from "../src/lib/data/puzzle-upsert";
import { gearDaily } from "../src/puzzles/gears/tables";
import type { PuzzleRegistry } from "../src/puzzles/registry";
import {
  type ContentFailure,
  type ContentFile,
  loadContentFiles,
  resolveCliOptions,
} from "./content-files";
import { findUnchanged } from "./seed-unchanged";
import { seedBookTexts } from "./seed-book-texts";
import { loadDeskContent, seedCaseFiles, seedLocks } from "./seed-desk";
import { seedPictogramGlyphs } from "./seed-pictogram-glyphs";
import { readDictionaryFile } from "../src/puzzles/word-ladder/dictionary";
import { seedWeekly } from "./seed-weekly";
import { seedWords } from "./seed-words";

type Db = typeof appDb;
type Lookups = Pick<typeof defaultLookups, "categories" | "types" | "volumes">;

export type SeedCounts = {
  inserted: number;
  updated: number;
  skipped: number;
  removed: number;
};

export type PendingRemoval = { typeKey: string; slug: string; attempts: number };
export type ConfirmRemoval = (pending: PendingRemoval[]) => boolean | Promise<boolean>;

const insertedFlag = sql<boolean>`(xmax = 0)`;

function tally(rows: { inserted: boolean }[]) {
  const inserted = rows.filter((row) => row.inserted).length;
  return { inserted, updated: rows.length - inserted, removed: 0 };
}

async function seedLookups(db: Db, lookups: Lookups) {
  const categories = await db
    .insert(puzzleCategories)
    .values(lookups.categories)
    .onConflictDoUpdate({
      target: puzzleCategories.key,
      set: { name: sql`excluded.name`, sort: sql`excluded.sort` },
    })
    .returning({ inserted: insertedFlag });

  const types = await db
    .insert(puzzleTypes)
    .values(lookups.types)
    .onConflictDoUpdate({
      target: puzzleTypes.key,
      set: {
        categoryKey: sql`excluded.category_key`,
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        subtypeTable: sql`excluded.subtype_table`,
        sort: sql`excluded.sort`,
      },
    })
    .returning({ inserted: insertedFlag });

  const volumeRows = await db
    .insert(volumes)
    .values(lookups.volumes)
    .onConflictDoUpdate({
      target: volumes.slug,
      set: {
        title: sql`excluded.title`,
        cover: sql`excluded.cover`,
        sort: sql`excluded.sort`,
      },
    })
    .returning({ inserted: insertedFlag });

  await upsertEventKinds(db);
  await upsertWebDimensions(db);
  await upsertCronJobs(db);
  await upsertFeedbackReasons(db);

  return {
    categories: tally(categories),
    types: tally(types),
    volumes: tally(volumeRows),
  };
}

/**
 * Moves every authored daily whose file has a new date in one transaction, release instant included,
 * so a run of dates can be shifted or swapped: file by file, a move would meet its neighbour's old date.
 * A date that is still taken rolls the whole move back, and the file's own upsert then reports it.
 */
async function moveAuthoredDailies(db: Db, files: ContentFile[]) {
  const wanted = new Map(
    files.flatMap(({ typeKey, slug, meta }) =>
      meta.daily ? [[`${typeKey}/${slug}`, meta.daily]] : [],
    ),
  );
  if (wanted.size === 0) return;
  const rows = await db
    .select({
      puzzleId: dailyPuzzles.puzzleId,
      typeKey: dailyPuzzles.typeKey,
      slug: puzzles.slug,
      date: dailyPuzzles.date,
    })
    .from(dailyPuzzles)
    .innerJoin(puzzles, eq(puzzles.id, dailyPuzzles.puzzleId))
    .where(isNull(dailyPuzzles.generatorVersion));
  const moves = rows.flatMap(({ puzzleId, typeKey, slug, date }) => {
    const next = wanted.get(`${typeKey}/${slug}`);
    return next && next !== date ? [{ puzzleId, typeKey, date: next }] : [];
  });
  if (moves.length === 0) return;
  try {
    await db.transaction(async (tx) => {
      await tx.delete(dailyPuzzles).where(
        inArray(
          dailyPuzzles.puzzleId,
          moves.map(({ puzzleId }) => puzzleId),
        ),
      );
      await tx.insert(dailyPuzzles).values(moves);
      for (const { puzzleId, date } of moves) {
        await tx
          .update(puzzles)
          .set({ publishedAt: londonMidnight(date) })
          .where(eq(puzzles.id, puzzleId));
      }
    });
  } catch (error) {
    const cause = error instanceof Error && error.cause ? error.cause : error;
    if (!(cause instanceof DatabaseError && cause.code === "23505")) throw error;
  }
}

/**
 * Upserts lookups, then every valid content file (supertype, subtype and children in one
 * transaction per puzzle), then removes puzzles of registered types that no longer have a file,
 * asking `confirmRemoval` first when any of them have attempts.
 * Generated dailies (`gear_daily` and `daily_puzzles` rows with a generator version) have no file and are never removed; an authored daily goes with its file.
 */
export async function seed({
  db,
  registry,
  contentDir,
  lookups = defaultLookups,
  bookTexts = defaultBookTexts,
  dictionary = [],
  pictogramGlyphs = defaultLookups.pictogramGlyphs,
  confirmRemoval = () => false,
}: {
  db: Db;
  registry: PuzzleRegistry;
  contentDir: string;
  lookups?: Lookups;
  bookTexts?: unknown;
  dictionary?: string[];
  pictogramGlyphs?: Parameters<typeof seedPictogramGlyphs>[1];
  confirmRemoval?: ConfirmRemoval;
}) {
  const lookupSummary = await seedLookups(db, lookups);
  const wordSummary = await seedWords(db, dictionary);
  const glyphSummary = await seedPictogramGlyphs(db, pictogramGlyphs);
  const bookTextSummary = await seedBookTexts(db, bookTexts);
  const { files, failures: parseFailures } = await loadContentFiles(
    registry,
    contentDir,
  );
  const failures: ContentFailure[] = [...parseFailures];
  const types: Record<string, SeedCounts> = Object.fromEntries(
    Object.keys(registry).map((key) => [
      key,
      { inserted: 0, updated: 0, skipped: 0, removed: 0 },
    ]),
  );

  const deskContent = await loadDeskContent(contentDir);
  if (!deskContent.failures.length) await seedCaseFiles(db, deskContent.desk);
  await moveAuthoredDailies(db, files);
  const unchanged = await findUnchanged(db, registry, files);
  for (const contentFile of files) {
    const { typeKey, slug, file, meta, content } = contentFile;
    if (unchanged.has(contentFile)) {
      types[typeKey].skipped += 1;
      continue;
    }
    try {
      const { inserted } = await upsertPuzzle(db, registry, {
        typeKey,
        meta,
        content,
      });
      types[typeKey][inserted ? "inserted" : "updated"] += 1;
    } catch (error) {
      const cause = (error as { cause?: Error }).cause ?? error;
      failures.push({
        typeKey,
        slug,
        file,
        error: cause instanceof Error ? cause.message : String(cause),
      });
    }
  }

  const discoveredSlugs = new Map<string, string[]>();
  for (const { typeKey, slug } of [...files, ...parseFailures]) {
    discoveredSlugs.set(typeKey, [...(discoveredSlugs.get(typeKey) ?? []), slug]);
  }
  const gone = await db
    .select({
      id: puzzles.id,
      typeKey: puzzles.typeKey,
      slug: puzzles.slug,
      attempts: count(attempts.id),
    })
    .from(puzzles)
    .leftJoin(attempts, eq(attempts.puzzleId, puzzles.id))
    .where(
      and(
        inArray(puzzles.typeKey, Object.keys(registry)),
        notInArray(
          puzzles.id,
          db.select({ id: gearDaily.puzzleId }).from(gearDaily),
        ),
        notInArray(
          puzzles.id,
          db
            .select({ id: dailyPuzzles.puzzleId })
            .from(dailyPuzzles)
            .where(isNotNull(dailyPuzzles.generatorVersion)),
        ),
        or(
          ...Object.keys(registry).map((typeKey) => {
            const slugs = discoveredSlugs.get(typeKey) ?? [];
            return and(
              eq(puzzles.typeKey, typeKey),
              slugs.length ? notInArray(puzzles.slug, slugs) : undefined,
            );
          }),
        ),
      ),
    )
    .groupBy(puzzles.id);

  const goneWithAttempts = gone.filter((puzzle) => puzzle.attempts > 0);
  const pending = goneWithAttempts.map(({ typeKey, slug, attempts }) => ({
    typeKey,
    slug,
    attempts,
  }));
  const blockedRemovals =
    pending.length && !(await confirmRemoval(pending)) ? pending : [];

  if (!blockedRemovals.length && gone.length) {
    const removed = await db
      .delete(puzzles)
      .where(
        and(
          inArray(
            puzzles.id,
            gone.map((puzzle) => puzzle.id),
          ),
          or(
            inArray(
              puzzles.id,
              goneWithAttempts.map((puzzle) => puzzle.id),
            ),
            notExists(
              db.select().from(attempts).where(eq(attempts.puzzleId, puzzles.id)),
            ),
          ),
        ),
      )
      .returning({ typeKey: puzzles.typeKey });
    for (const { typeKey } of removed) types[typeKey].removed += 1;
  }

  const deskSummary = deskContent.failures.length
    ? { locks: 0, failures: deskContent.failures }
    : await seedLocks(db, deskContent.desk);

  return {
    desk: deskSummary,
    lookups: { ...lookupSummary, pictogramGlyphs: glyphSummary },
    bookTexts: bookTextSummary,
    words: wordSummary,
    types,
    failures,
    blockedRemovals,
  };
}

const describePending = (pending: PendingRemoval[]) =>
  pending
    .map(({ typeKey, slug, attempts }) => `  ${typeKey}/${slug}: ${attempts} attempts`)
    .join("\n");

/**
 * Removal with attempts is confirmed by `SEED_CONFIRM_REMOVE` (comma-separated `<type>/<slug>` or
 * `all`) covering every pending puzzle, else by a y/N prompt when interactive, else refused.
 */
export function createConfirmRemoval({
  confirmList = process.env.SEED_CONFIRM_REMOVE,
  interactive = Boolean(process.stdin.isTTY),
  ask = async (question: string) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return await rl.question(question);
    } finally {
      rl.close();
    }
  },
}: {
  confirmList?: string;
  interactive?: boolean;
  ask?: (question: string) => Promise<string>;
} = {}): ConfirmRemoval {
  const confirmed = new Set(
    (confirmList ?? "").split(",").map((entry) => entry.trim()),
  );
  return async (pending) => {
    if (
      confirmed.has("all") ||
      pending.every(({ typeKey, slug }) => confirmed.has(`${typeKey}/${slug}`))
    ) {
      return true;
    }
    if (!interactive) return false;
    const answer = await ask(
      `These puzzles have no content file and their attempts will be deleted:\n${describePending(pending)}\nRemove them? (y/N) `,
    );
    return ["y", "yes"].includes(answer.trim().toLowerCase());
  };
}

async function main() {
  const { registry, contentDir } = await resolveCliOptions(process.argv.slice(2));
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL_UNPOOLED!),
  });
  try {
    const db = drizzle({ client: pool, relations });
    const summary = await seed({
      db,
      registry,
      contentDir,
      dictionary: readDictionaryFile(),
      confirmRemoval: createConfirmRemoval(),
    });
    for (const [name, counts] of Object.entries(summary.lookups)) {
      console.log(`lookups ${name}: ${counts.inserted} inserted, ${counts.updated} updated`);
    }
    console.log(`words: ${summary.words.inserted} inserted, ${summary.words.total} in dictionary`);
    for (const failure of summary.words.failures) console.error(`FAIL ${failure}`);
    console.log(`book texts: ${summary.bookTexts.texts}`);
    for (const failure of summary.bookTexts.failures) {
      console.error(`FAIL ${failure}`);
    }
    for (const [typeKey, counts] of Object.entries(summary.types)) {
      console.log(
        `${typeKey}: ${counts.inserted} inserted, ${counts.updated} updated, ${counts.skipped} skipped, ${counts.removed} removed`,
      );
    }
    for (const failure of summary.failures) {
      console.error(
        `FAIL ${path.relative(process.cwd(), failure.file)}: ${failure.error}`,
      );
    }
    if (summary.blockedRemovals.length) {
      console.error(
        `FAIL removal not confirmed, nothing removed. Puzzles with no content file have attempts:\n${describePending(summary.blockedRemovals)}\nSet SEED_CONFIRM_REMOVE to a comma-separated list of <type>/<slug>, or all, to confirm.`,
      );
    }
    console.log(`desk: ${summary.desk.locks} locks`);
    for (const failure of summary.desk.failures) console.error(`FAIL content/desk.ts: ${failure}`);
    const weeklySummary = await seedWeekly(db, weekly);
    console.log(`weekly: ${weeklySummary.weeks} weeks`);
    for (const failure of weeklySummary.failures) {
      console.error(`FAIL content/weekly.ts: ${failure}`);
    }
    process.exitCode =
      summary.failures.length ||
      summary.bookTexts.failures.length ||
      summary.words.failures.length ||
      summary.blockedRemovals.length ||
      summary.desk.failures.length ||
      weeklySummary.failures.length
        ? 1
        : 0;
  } finally {
    await pool.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
