import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { deskPlaceEnum, userSolves } from "@/db/schema";
import { isPublished, notHidden } from "@/lib/data/puzzles";
import { openReport } from "@/lib/desk-case";
import { type DeskLock, type DeskProgress, isUnlocked, lockMessage } from "@/lib/desk-locks";

export type DeskPlace = (typeof deskPlaceEnum.enumValues)[number];
export const DESK_PLACES = deskPlaceEnum.enumValues;

const puzzleColumns = { id: true, typeKey: true, slug: true, title: true, difficulty: true } as const;
const withType = { type: { columns: { name: true } } } as const;

/** Everything tucked away on the Desk and what opens each lock, the same for every player. Never sent as it is. */
async function getDeskContent() {
  "use cache";
  cacheLife("hours");
  cacheTag("puzzles");
  const [hidden, caseFiles, locks] = await Promise.all([
    db.query.hiddenPuzzles.findMany({
      where: { place: { isNotNull: true }, puzzle: { RAW: isPublished } },
      columns: { place: true },
      with: { puzzle: { columns: puzzleColumns, with: withType } },
    }),
    db.query.caseFiles.findMany({
      columns: { slug: true, title: true, place: true },
      orderBy: { slug: "asc" },
      with: {
        paragraphs: { columns: { body: true, revealPosition: true, closesCase: true }, orderBy: { position: "asc" } },
        puzzles: {
          columns: { puzzleId: true, casePosition: true },
          where: { puzzle: { RAW: isPublished } },
          orderBy: { casePosition: "asc" },
          with: { puzzle: { columns: puzzleColumns, with: withType } },
        },
      },
    }),
    db.query.deskLocks.findMany({
      columns: { place: true, hint: true, solveThreshold: true },
      with: {
        puzzles: { columns: {}, with: { puzzle: { columns: { id: true, title: true } } } },
        types: { columns: {}, with: { type: { columns: { key: true, name: true } } } },
        keys: { columns: {}, with: { hidden: { columns: {}, with: { puzzle: { columns: { id: true, title: true } } } } } },
      },
    }),
  ]);
  return {
    hidden,
    caseFiles,
    locks: locks.map(
      (lock): DeskLock => ({
        place: lock.place,
        hint: lock.hint,
        solveThreshold: lock.solveThreshold,
        puzzles: lock.puzzles.map(({ puzzle }) => puzzle),
        types: lock.types.map(({ type }) => type),
        keys: lock.keys.map(({ hidden }) => hidden.puzzle),
      }),
    ),
  };
}

/** For each type a lock names, how many of its listed, curated puzzles the player has not solved. */
async function unsolvedByType(userId: string, typeKeys: string[]) {
  if (typeKeys.length === 0) return new Map<string, number>();
  const rows = await db.execute<{ type_key: string; unsolved: number }>(sql`
    select p.type_key, count(*)::integer as unsolved
    from puzzles p
    where p.type_key in ${typeKeys}
      and p.published_at <= now()
      and ${notHidden()}
      and not exists (select 1 from daily_puzzles d where d.puzzle_id = p.id)
      and not exists (select 1 from gear_daily g where g.puzzle_id = p.id)
      and not exists (
        select 1 from attempts a
        where a.puzzle_id = p.id and a.user_id = ${userId} and a.completed_at is not null
      )
    group by p.type_key
  `);
  return new Map(rows.rows.map((row) => [row.type_key, row.unsolved]));
}

/** The player's solves and, for the types `locks` name, what is left to complete each. */
async function progressOf(userId: string, locks: DeskLock[]): Promise<DeskProgress> {
  const [solvedRows, unsolved] = await Promise.all([
    db.select({ puzzleId: userSolves.puzzleId }).from(userSolves).where(eq(userSolves.userId, userId)),
    unsolvedByType(userId, [...new Set(locks.flatMap(({ types }) => types.map(({ key }) => key)))]),
  ]);
  return { solved: new Set(solvedRows.map(({ puzzleId }) => puzzleId)), unsolvedByType: unsolved };
}

type Listed = Awaited<ReturnType<typeof getDeskContent>>["hidden"][number]["puzzle"];

/**
 * Every place on the Desk with what the player may see there. A locked drawer whose condition the player has not met
 * comes back with its message and no contents, so nothing inside it reaches the client: unlock state is derived here,
 * from the player's solves, each time the Desk is read.
 */
export async function getDeskDrawers(userId: string) {
  const content = await getDeskContent();
  const progress = await progressOf(userId, content.locks);
  const sheet = (puzzle: Listed) => ({
    id: puzzle.id,
    typeKey: puzzle.typeKey,
    href: `/puzzles/${puzzle.typeKey}/${puzzle.slug}`,
    title: puzzle.title,
    typeName: puzzle.type.name,
    difficulty: puzzle.difficulty,
    solved: progress.solved.has(puzzle.id),
  });

  return DESK_PLACES.map((place) => {
    const lock = content.locks.find((candidate) => candidate.place === place);
    if (lock && !isUnlocked(lock, progress)) {
      return { place, locked: true as const, message: lockMessage(lock, progress) };
    }
    return {
      place,
      locked: false as const,
      keyed: lock !== undefined,
      sheets: content.hidden.filter((hidden) => hidden.place === place).map(({ puzzle }) => sheet(puzzle)),
      caseFiles: content.caseFiles
        .filter((caseFile) => caseFile.place === place)
        .map(({ slug, title, paragraphs, puzzles }) => ({
          slug,
          title,
          ...openReport(
            paragraphs,
            puzzles.map(({ puzzleId, casePosition }) => ({ id: puzzleId, casePosition })),
            progress.solved,
          ),
          sheets: puzzles.map(({ puzzle }) => sheet(puzzle)),
        })),
    };
  });
}

/**
 * Where a hidden puzzle lies when that place is locked, so its solve page can ask whether this player may open it.
 * Null for a listed puzzle, or one tucked somewhere open.
 */
export async function getPuzzleLock(typeKey: string, slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("puzzles");
  const puzzle = await db.query.puzzles.findFirst({
    where: { typeKey, slug },
    columns: {},
    with: { hidden: { columns: { place: true }, with: { caseFile: { columns: { place: true } } } } },
  });
  const place = puzzle?.hidden?.place ?? puzzle?.hidden?.caseFile?.place ?? null;
  if (!place) return null;
  const { locks } = await getDeskContent();
  return locks.find((lock) => lock.place === place) ?? null;
}

/** Whether a player has met a lock's condition, read from their solves now. */
export async function hasUnlocked(userId: string, lock: DeskLock) {
  return isUnlocked(lock, await progressOf(userId, [lock]));
}
