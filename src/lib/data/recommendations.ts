import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { eq, getViewSelectedFields, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  puzzleTypes,
  userSolves,
  userTypeActivity,
  userTypeStats,
} from "@/db/schema";
import { isListed } from "@/lib/data/puzzles";
import { requireUser } from "@/lib/data/user";
import {
  recommend,
  type Candidate,
  type TypeDifficultyStats,
} from "@/lib/recommend";
import { londonDate, untilLondonMidnight } from "@/utils/london-time";

/** Every published puzzle that is not a daily or in a weekly pair, with its type and category names. Same for everyone. */
async function getCandidates(): Promise<Candidate[]> {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  const rows = await db.query.puzzles.findMany({
    where: {
      RAW: (puzzle) => sql`${isListed(puzzle)}
        and not exists (select 1 from daily_puzzles d where d.puzzle_id = ${puzzle.id})
        and not exists (select 1 from gear_daily g where g.puzzle_id = ${puzzle.id})
        and not exists (select 1 from weekly_puzzles w where w.puzzle_id = ${puzzle.id})`,
    },
    columns: { id: true, slug: true, title: true, difficulty: true },
    with: {
      type: {
        columns: { key: true, name: true },
        with: { category: { columns: { key: true, name: true } } },
      },
    },
  });
  return rows.map(({ type, ...puzzle }) => ({
    ...puzzle,
    typeKey: type.key,
    typeName: type.name,
    categoryKey: type.category.key,
    categoryName: type.category.name,
  }));
}

/** Types by solves across all users, most first, then catalogue order. Types nobody has solved still appear, last. */
async function getPopularTypeKeys() {
  "use cache";
  cacheLife("days");
  cacheTag("puzzles");
  const rows = await db
    .select({ key: puzzleTypes.key })
    .from(puzzleTypes)
    .leftJoin(userSolves, eq(userSolves.typeKey, puzzleTypes.key))
    .groupBy(puzzleTypes.key, puzzleTypes.sort)
    .orderBy(sql`count(${userSolves.attemptId}) desc`, puzzleTypes.sort);
  return rows.map(({ key }) => key);
}

/** Medians per type and difficulty, for the step-up and the speed comparisons. */
async function getTypeDifficultyStats(userId: string) {
  const { rows } = await db.execute<TypeDifficultyStats>(sql`
    select
      s.type_key as "typeKey",
      p.difficulty,
      count(*)::integer as solves,
      round(percentile_cont(0.5) within group (order by s.duration_ms))::integer as "medianDurationMs"
    from user_solves s
    join puzzles p on p.id = s.puzzle_id
    where s.user_id = ${userId}
    group by s.type_key, p.difficulty
  `);
  return rows;
}

/** What the scorer reads that is the same for every player, so a batch run reads it once. */
export async function getPickCatalogue() {
  const [candidates, popularTypeKeys] = await Promise.all([
    getCandidates(),
    getPopularTypeKeys(),
  ]);
  return { candidates, popularTypeKeys };
}

/**
 * The pure scorer over one user's activity and stats. The signal weights and their reasons are in
 * `src/lib/recommend.ts`; nothing is stored. It does not authorise: the caller is that user or a cron run.
 */
export async function getRecommendationsFor(
  userId: string,
  catalogue: ReturnType<typeof getPickCatalogue>,
  now = new Date(),
) {
  const [{ candidates, popularTypeKeys }, activity, stats, byDifficulty, favourites, solved] =
    await Promise.all([
      catalogue,
      db
        .select({
          ...getViewSelectedFields(userTypeActivity),
          categoryKey: puzzleTypes.categoryKey,
        })
        .from(userTypeActivity)
        .innerJoin(puzzleTypes, eq(puzzleTypes.key, userTypeActivity.typeKey))
        .where(eq(userTypeActivity.userId, userId)),
      db.select().from(userTypeStats).where(eq(userTypeStats.userId, userId)),
      getTypeDifficultyStats(userId),
      db.query.userFavouriteTypes.findMany({
        where: { userId },
        columns: { typeKey: true },
      }),
      db.query.attempts.findMany({
        where: { userId, completedAt: { isNotNull: true } },
        columns: { puzzleId: true },
      }),
    ]);

  return recommend({
    today: londonDate(now),
    activity,
    stats: stats.map(({ avgHints, ...row }) => ({
      ...row,
      avgHints: Number(avgHints),
    })),
    byDifficulty,
    favouriteTypeKeys: favourites.map(({ typeKey }) => typeKey),
    solvedPuzzleIds: solved.map(({ puzzleId }) => puzzleId),
    candidates,
    popularTypeKeys,
  });
}

/** The Desk's "Recommended for you" shelf. */
export async function getRecommendations() {
  const { id: userId } = await requireUser();
  return getRecommendationsFor(userId, getPickCatalogue());
}
