import { eq, isNull } from "drizzle-orm";
import type { db as appDb } from "../src/db";
import { dailyPuzzles, puzzles, volumes } from "../src/db/schema/core";
import type { PuzzleRegistry } from "../src/puzzles/registry";
import { londonMidnight } from "../src/utils/london-time";
import type { ContentFile } from "./content-files";

type Db = typeof appDb;

function canonical(value: unknown): unknown {
  if (value === undefined) return null;
  if (Array.isArray(value)) {
    const items = value.map(canonical);
    return items.some((item) => typeof item === "object" && item !== null)
      ? items.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
      : items;
  }
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, entry]) => [key, canonical(entry)]),
    );
  }
  return value;
}

const same = (a: unknown, b: unknown) =>
  JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

/**
 * The files whose puzzle is already stored exactly as the seed would write it: the supertype row,
 * the authored daily and, for a type that implements `readContent`, its own and child rows.
 * One batched read for the supertype and one per type, compared in memory, so a stored value that
 * differs in any way leaves its file out and the seed upserts it as before.
 */
export async function findUnchanged(
  db: Db,
  registry: PuzzleRegistry,
  files: ContentFile[],
) {
  const unchanged = new Set<ContentFile>();
  const candidates = files.filter(
    ({ typeKey }) => registry[typeKey]?.readContent,
  );
  if (candidates.length === 0) return unchanged;

  const stored = new Map(
    (
      await db
        .select({
          typeKey: puzzles.typeKey,
          slug: puzzles.slug,
          title: puzzles.title,
          difficulty: puzzles.difficulty,
          sourceNote: puzzles.sourceNote,
          publishedAt: puzzles.publishedAt,
          volume: volumes.slug,
          volumePosition: puzzles.volumePosition,
          daily: dailyPuzzles.date,
        })
        .from(puzzles)
        .leftJoin(volumes, eq(volumes.id, puzzles.volumeId))
        .leftJoin(dailyPuzzles, eq(dailyPuzzles.puzzleId, puzzles.id))
        .where(isNull(dailyPuzzles.generatorVersion))
    ).map((row) => [`${row.typeKey}/${row.slug}`, row]),
  );

  const typeKeys = [...new Set(candidates.map(({ typeKey }) => typeKey))];
  const contents = new Map(
    await Promise.all(
      typeKeys.map(
        async (typeKey) =>
          [typeKey, await registry[typeKey].readContent!(db)] as const,
      ),
    ),
  );

  for (const file of candidates) {
    const { typeKey, slug, meta } = file;
    const row = stored.get(`${typeKey}/${slug}`);
    const storedContent = contents.get(typeKey)?.get(slug);
    if (!row || storedContent === undefined) continue;
    const publishedAt = meta.daily
      ? londonMidnight(meta.daily)
      : (meta.publishedAt ?? null);
    if (
      row.title === meta.title &&
      row.difficulty === meta.difficulty &&
      row.sourceNote === (meta.sourceNote ?? null) &&
      (row.publishedAt?.getTime() ?? null) === (publishedAt?.getTime() ?? null) &&
      row.volume === (meta.volume ?? null) &&
      row.volumePosition ===
        (meta.volume !== undefined ? (meta.volumePosition ?? null) : null) &&
      row.daily === (meta.daily ?? null) &&
      same(
        storedContent,
        registry[typeKey].canonicalContent?.(file.content) ?? file.content,
      )
    ) {
      unchanged.add(file);
    }
  }
  return unchanged;
}
