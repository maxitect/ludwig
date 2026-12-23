import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { and, eq, inArray, notExists, notInArray } from "drizzle-orm";
import { z } from "zod";
import type { db as appDb } from "../src/db";
import { puzzles } from "../src/db/schema/core";
import {
  caseFileInsertSchema,
  caseFileParagraphInsertSchema,
  caseFileParagraphs,
  caseFiles,
  deskLockInsertSchema,
  deskLockKeys,
  deskLockPuzzles,
  deskLocks,
  deskLockTypes,
  hiddenPuzzles,
} from "../src/db/schema/desk";
import type { ContentFailure, ContentFile } from "./content-files";

type Db = typeof appDb;

const paragraphSchema = z.union([
  z.string().min(1).transform((body) => ({ body, revealPosition: null, closesCase: false })),
  caseFileParagraphInsertSchema
    .pick({ body: true, revealPosition: true, closesCase: true })
    .extend({ body: z.string().min(1) })
    .transform(({ body, revealPosition, closesCase }) => ({ body, revealPosition: revealPosition ?? null, closesCase: closesCase ?? false })),
]);

const puzzleRefSchema = z.object({ type: z.string(), slug: z.string() });

/** `content/desk.ts`: the case files kept in the drawers, and what opens each locked drawer. */
export const deskContentSchema = z.object({
  caseFiles: z.array(
    caseFileInsertSchema.extend({
      report: z.array(paragraphSchema).min(1),
    }),
  ),
  locks: z.array(
    deskLockInsertSchema.extend({
      puzzles: z.array(puzzleRefSchema).default([]),
      types: z.array(z.string()).default([]),
      keys: z.array(puzzleRefSchema).default([]),
    }),
  ),
});

export type DeskContent = z.input<typeof deskContentSchema>;
type Desk = z.output<typeof deskContentSchema>;

const EMPTY: Desk = { caseFiles: [], locks: [] };

/** Reads `<contentDir>/desk.ts` when there is one; a content directory without it has an empty desk. */
export async function loadDeskContent(contentDir: string) {
  const file = path.join(contentDir, "desk.ts");
  if (!existsSync(file)) return { file, desk: EMPTY, failures: [] as string[] };
  const { desk } = (await import(pathToFileURL(file).href)) as { desk: unknown };
  const parsed = deskContentSchema.safeParse(desk);
  if (!parsed.success) {
    return {
      file,
      desk: EMPTY,
      failures: parsed.error.issues.map(
        (issue) => `desk[${issue.path.join(".")}]: ${issue.message}`,
      ),
    };
  }
  return { file, desk: parsed.data, failures: [] as string[] };
}

const refKey = ({ type, slug }: { type: string; slug: string }) => `${type}/${slug}`;

/**
 * The rules a desk must keep that a schema cannot: every case file holds puzzles numbered from 1 and published together, every hidden puzzle's
 * case file exists, and every lock names at least one condition, only puzzles and types that exist, and keys that are
 * hidden puzzles tucked somewhere other than the drawer they open. A jam is a drawer's, has one key and no other
 * condition, and that key is tucked at the jammed drawer itself, published no later than anything else in it.
 */
export function verifyDesk(
  desk: Desk,
  files: ContentFile[],
  typeKeys: readonly string[],
  weekly: readonly { first: { type: string; slug: string }; second: { type: string; slug: string } }[] = [],
) {
  const failures: string[] = [];
  const byRef = new Map(files.map((file) => [refKey({ type: file.typeKey, slug: file.slug }), file]));
  const cases = new Map(desk.caseFiles.map((caseFile) => [caseFile.slug, caseFile]));
  const releaseOf = (file: ContentFile) => file.meta.publishedAt?.getTime() ?? Infinity;
  const placeOf = (file: ContentFile) =>
    file.meta.hidden?.place ?? cases.get(file.meta.hidden?.caseSlug ?? "")?.place ?? null;

  for (const file of files) {
    const caseSlug = file.meta.hidden?.caseSlug;
    if (caseSlug && !cases.has(caseSlug)) {
      failures.push(`${file.typeKey}/${file.slug}: hidden.caseSlug "${caseSlug}" is not a case file in desk.ts`);
    }
  }
  for (const caseFile of desk.caseFiles) {
    const filed = files.filter(({ meta }) => meta.hidden?.caseSlug === caseFile.slug);
    const positions = filed.map(({ meta }) => meta.hidden?.casePosition ?? 0).sort((a, b) => a - b);
    if (new Set(filed.map(releaseOf)).size > 1) failures.push(`case file ${caseFile.slug}: its puzzles are not all published at the same time`);
    if (positions.length === 0) failures.push(`case file ${caseFile.slug}: holds no puzzles`);
    else if (positions.some((position, index) => position !== index + 1)) {
      failures.push(`case file ${caseFile.slug}: casePosition must run 1 to ${positions.length}, found ${positions.join(", ")}`);
    }
    for (const { revealPosition, closesCase } of caseFile.report) {
      if (revealPosition !== null && closesCase) failures.push(`case file ${caseFile.slug}: a paragraph cannot be both revealed by a puzzle and closing`);
      if (revealPosition !== null && !positions.includes(revealPosition)) {
        failures.push(`case file ${caseFile.slug}: a paragraph is revealed by position ${revealPosition}, which the case does not have`);
      }
    }
    if (!caseFile.report.some(({ closesCase }) => closesCase)) failures.push(`case file ${caseFile.slug}: has no closing paragraph (closesCase: true)`);
  }
  for (const lock of desk.locks) {
    const where = `lock ${lock.place}`;
    const jam = lock.fastening === "jam";
    if (jam) {
      if (lock.place === "under-pad") failures.push(`${where}: only a drawer jams`);
      if (lock.keys.length !== 1 || lock.solveThreshold != null || lock.puzzles.length || lock.types.length) {
        failures.push(`${where}: a jam has exactly one condition, one key`);
      }
    } else if (lock.solveThreshold == null && !lock.puzzles.length && !lock.types.length && !lock.keys.length) {
      failures.push(`${where}: names no condition (solveThreshold, puzzles, types or keys)`);
    }
    for (const ref of lock.puzzles) {
      if (!byRef.has(refKey(ref))) failures.push(`${where}: puzzle ${refKey(ref)} does not exist`);
    }
    for (const type of lock.types) {
      if (!typeKeys.includes(type)) failures.push(`${where}: type ${type} does not exist`);
    }
    for (const ref of lock.keys) {
      const file = byRef.get(refKey(ref));
      if (!file) failures.push(`${where}: key ${refKey(ref)} does not exist`);
      else if (!file.meta.hidden) failures.push(`${where}: key ${refKey(ref)} is not a hidden puzzle`);
      else if (jam) {
        if (file.meta.hidden.place !== lock.place) failures.push(`${where}: a jam's key lies at the drawer itself, and ${refKey(ref)} does not`);
        for (const inside of files) {
          if (placeOf(inside) === lock.place && releaseOf(inside) < releaseOf(file)) {
            failures.push(`${where}: ${inside.typeKey}/${inside.slug} is published before the key that frees it, ${refKey(ref)}`);
          }
        }
      } else if (placeOf(file) === lock.place) failures.push(`${where}: key ${refKey(ref)} is inside the drawer it opens`);
    }
  }
  for (const week of weekly) {
    for (const ref of [week.first, week.second]) {
      if (byRef.get(refKey(ref))?.meta.hidden) failures.push(`weekly: ${refKey(ref)} is a hidden puzzle, and the weekly pair is listed`);
    }
  }
  return failures;
}

export function deskFailures(file: string, messages: string[]): ContentFailure[] {
  return messages.map((error) => ({ typeKey: "desk", slug: "desk", file, error }));
}

/** Writes the case files and clears their reports, before the puzzles that lie in them are seeded (a report's reveal rule points at those puzzles, so it is written after them). */
export async function seedCaseFiles(db: Db, desk: Desk) {
  await db.transaction(async (tx) => {
    for (const { slug, title, place } of desk.caseFiles) {
      const caseFile = { slug, title, place };
      await tx
        .insert(caseFiles)
        .values(caseFile)
        .onConflictDoUpdate({ target: caseFiles.slug, set: { title: caseFile.title, place: caseFile.place } });
      await tx.delete(caseFileParagraphs).where(eq(caseFileParagraphs.caseSlug, caseFile.slug));
    }
  });
}

/**
 * Removes case files no longer in the content, once the puzzles have moved off them, and writes every case file's report and rewrites every lock from the
 * content in one transaction. Nothing here is player data: unlock state is derived at read time.
 */
export async function seedLocks(db: Db, desk: Desk) {
  const failures: string[] = [];
  const refs = desk.locks.flatMap((lock) => [...lock.puzzles, ...lock.keys]);
  const rows = refs.length
    ? await db
        .select({ id: puzzles.id, typeKey: puzzles.typeKey, slug: puzzles.slug })
        .from(puzzles)
        .where(inArray(puzzles.slug, [...new Set(refs.map(({ slug }) => slug))]))
    : [];
  const ids = new Map(rows.map((row) => [refKey({ type: row.typeKey, slug: row.slug }), row.id]));
  const resolve = (ref: { type: string; slug: string }, place: Desk["locks"][number]["place"]) => {
    const id = ids.get(refKey(ref));
    if (!id) failures.push(`desk lock ${place}: unknown puzzle ${refKey(ref)}`);
    return id ? [{ place, puzzleId: id }] : [];
  };
  const lockPuzzles = desk.locks.flatMap((lock) => lock.puzzles.flatMap((ref) => resolve(ref, lock.place)));
  const lockKeys = desk.locks.flatMap((lock) => lock.keys.flatMap((ref) => resolve(ref, lock.place)));
  if (failures.length) return { locks: 0, failures };

  await db.transaction(async (tx) => {
    const slugs = desk.caseFiles.map(({ slug }) => slug);
    await tx
      .delete(caseFiles)
      .where(
        and(
          slugs.length ? notInArray(caseFiles.slug, slugs) : undefined,
          notExists(tx.select().from(hiddenPuzzles).where(eq(hiddenPuzzles.caseSlug, caseFiles.slug))),
        ),
      );
    for (const { slug, report } of desk.caseFiles) {
      await tx.delete(caseFileParagraphs).where(eq(caseFileParagraphs.caseSlug, slug));
      await tx
        .insert(caseFileParagraphs)
        .values(report.map((paragraph, index) => ({ caseSlug: slug, position: index + 1, ...paragraph })));
    }
    await tx.delete(deskLocks);
    if (!desk.locks.length) return;
    await tx.insert(deskLocks).values(desk.locks.map(({ place, fastening, hint, solveThreshold }) => ({ place, fastening, hint, solveThreshold })));
    if (lockPuzzles.length) await tx.insert(deskLockPuzzles).values(lockPuzzles);
    if (lockKeys.length) await tx.insert(deskLockKeys).values(lockKeys);
    const types = desk.locks.flatMap(({ place, types }) => types.map((typeKey) => ({ place, typeKey })));
    if (types.length) await tx.insert(deskLockTypes).values(types);
  });
  return { locks: desk.locks.length, failures };
}
