import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { deskPlaceEnum, userSolves } from "@/db/schema";
import { isDueOn, notHidden } from "@/lib/data/puzzles";
import { openReport } from "@/lib/desk-case";
import { type DeskLock, type DeskProgress, isUnlocked, lockMessage } from "@/lib/desk-locks";
import { londonDate, untilLondonMidnight } from "@/utils/london-time";

export type DeskPlace = (typeof deskPlaceEnum.enumValues)[number];
export const DESK_PLACES = deskPlaceEnum.enumValues;

/**
 * What a jam says when it comes free, by its drawer. Server only: the line names what its key puzzle answers, so it
 * travels with an open drawer and never in the client's bundle.
 */
const JAM_FREED: Partial<Record<DeskPlace, string>> = {
  "right-bottom": "Reach behind and lift out the winding key.",
};

const puzzleColumns = { id: true, typeKey: true, slug: true, title: true, difficulty: true } as const;
const withType = { type: { columns: { name: true } } } as const;

/** Every lock and jam, with what opens it. */
async function getDeskLocks() {
  "use cache";
  cacheLife("max");
  cacheTag("puzzles");
  const locks = await db.query.deskLocks.findMany({
    columns: { place: true, fastening: true, hint: true, solveThreshold: true },
    with: {
      puzzles: { columns: {}, with: { puzzle: { columns: { id: true, title: true } } } },
      types: { columns: {}, with: { type: { columns: { key: true, name: true } } } },
      keys: { columns: {}, with: { hidden: { columns: {}, with: { puzzle: { columns: { id: true, title: true } } } } } },
    },
  });
  return locks.map(
    (lock): DeskLock => ({
      place: lock.place,
      fastening: lock.fastening,
      hint: lock.hint,
      solveThreshold: lock.solveThreshold,
      puzzles: lock.puzzles.map(({ puzzle }) => puzzle),
      types: lock.types.map(({ type }) => type),
      keys: lock.keys.map(({ hidden }) => hidden.puzzle),
    }),
  );
}

/**
 * Everything tucked away on the Desk that is out on the London day `today`, the same for every player. Never sent as it
 * is. A case file with nothing out is left out. A jam whose key is not out is left out with everything in its drawer, which
 * is then an ordinary empty one: nothing could free it, and `getPuzzleLock` keeps its puzzles' pages shut.
 */
async function getDeskContent(today: string) {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  const [hidden, caseFiles, locks] = await Promise.all([
    db.query.hiddenPuzzles.findMany({
      where: { place: { isNotNull: true }, puzzle: { RAW: isDueOn(today) } },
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
          where: { puzzle: { RAW: isDueOn(today) } },
          orderBy: { casePosition: "asc" },
          with: { puzzle: { columns: puzzleColumns, with: withType } },
        },
      },
    }),
    getDeskLocks(),
  ]);
  const out = new Set(hidden.map(({ puzzle }) => puzzle.id));
  const held = new Set<DeskPlace | null>(
    locks.filter(({ fastening, keys }) => fastening === "jam" && !keys.some(({ id }) => out.has(id))).map(({ place }) => place),
  );
  return {
    hidden: hidden.filter(({ place }) => !held.has(place)),
    caseFiles: caseFiles.filter(({ place, puzzles }) => puzzles.length > 0 && !held.has(place)),
    locks: locks.filter(({ place }) => !held.has(place)),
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
 * Every place on the Desk with what the player may see there. A shut drawer whose condition the player has not met
 * comes back with its message and no contents, so nothing inside it reaches the client: unlock state is derived here,
 * from the player's solves, each time the Desk is read. A shut jam also sends the one card that frees it, its key's, and
 * a freed one its `freed` line until a puzzle of its case is solved.
 * `today` is London's date from the clock, so the first read after midnight has the day's releases.
 */
export async function getDeskDrawers(userId: string, today = londonDate(new Date())) {
  const content = await getDeskContent(today);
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
      const shut = { place, locked: true as const, message: lockMessage(lock, progress) };
      if (lock.fastening === "lock") return { ...shut, fastening: lock.fastening };
      const key = content.hidden.find(({ puzzle }) => lock.keys.some(({ id }) => id === puzzle.id))!;
      return { ...shut, fastening: lock.fastening, scrap: sheet(key.puzzle) };
    }
    const caseFiles = content.caseFiles
      .filter((caseFile) => caseFile.place === place)
      .map(({ slug, title, paragraphs, puzzles }) => ({
        slug,
        title,
        ...openReport(paragraphs, puzzles, progress.solved),
        sheets: puzzles.map(({ puzzle }) => sheet(puzzle)),
      }));
    const freed = lock?.fastening === "jam" ? JAM_FREED[place] : undefined;
    const untouched = !caseFiles.some(({ sheets }) => sheets.some(({ solved }) => solved));
    return {
      place,
      locked: false as const,
      keyed: lock?.fastening === "lock",
      sheets: content.hidden.filter((hidden) => hidden.place === place).map(({ puzzle }) => sheet(puzzle)),
      caseFiles,
      ...(freed && untouched ? { freed } : {}),
    };
  });
}

/**
 * The lock or jam over the place a hidden puzzle lies in, so its solve page can ask whether this player may open it.
 * Null for a listed puzzle, one tucked somewhere open, or a jam's own key, which is what frees it. Takes no date, so a
 * jam shuts its puzzles' pages whether or not its key is out yet. A slug that is not there yet is asked for again soon:
 * a deploy seeds while the old one still serves, which would otherwise hold a new drawer puzzle as open.
 */
export async function getPuzzleLock(typeKey: string, slug: string) {
  "use cache";
  cacheTag("puzzles");
  const puzzle = await db.query.puzzles.findFirst({
    where: { typeKey, slug },
    columns: { id: true },
    with: { hidden: { columns: { place: true }, with: { caseFile: { columns: { place: true } } } } },
  });
  if (!puzzle) {
    cacheLife("unpublished");
    return null;
  }
  cacheLife("max");
  const place = puzzle.hidden?.place ?? puzzle.hidden?.caseFile?.place ?? null;
  if (!place) return null;
  const lock = (await getDeskLocks()).find((candidate) => candidate.place === place);
  if (!lock || (lock.fastening === "jam" && lock.keys.some(({ id }) => id === puzzle.id))) return null;
  return lock;
}

/**
 * The place of the case file a puzzle's solve page leads back to: the one it belongs to, or the one in the drawer whose
 * jam it frees. Null for every other puzzle. The place alone, because the key's page is sent while its drawer is still
 * jammed and may not name what lies inside. Cached as `getPuzzleLock` is.
 */
export async function getCaseFilePlace(typeKey: string, slug: string): Promise<DeskPlace | null> {
  "use cache";
  cacheTag("puzzles");
  const puzzle = await db.query.puzzles.findFirst({
    where: { typeKey, slug },
    columns: { id: true },
    with: { hidden: { columns: {}, with: { caseFile: { columns: { place: true } } } } },
  });
  if (!puzzle) {
    cacheLife("unpublished");
    return null;
  }
  cacheLife("max");
  if (!puzzle.hidden) return null;
  if (puzzle.hidden.caseFile) return puzzle.hidden.caseFile.place;
  const jam = (await getDeskLocks()).find(({ fastening, keys }) => fastening === "jam" && keys.some(({ id }) => id === puzzle.id));
  if (!jam) return null;
  const caseFile = await db.query.caseFiles.findFirst({ where: { place: jam.place }, columns: { place: true } });
  return caseFile?.place ?? null;
}

/** Whether a player has met a lock's condition, read from their solves now. */
export async function hasUnlocked(userId: string, lock: DeskLock) {
  return isUnlocked(lock, await progressOf(userId, [lock]));
}
