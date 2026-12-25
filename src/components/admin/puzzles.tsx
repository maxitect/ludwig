import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDuration } from "@/utils/format-duration";
import { Count, Tile } from "@/components/casebook/stat-tiles";
import {
  AdminTable,
  PLAY_COUNTS,
  PlayNote,
  RangeNav,
  Read,
  adminLink,
  formatStamp,
  percent,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import { PageFunnel } from "@/components/admin/pages";
import { BarList } from "@/components/admin/bar-list";
import { TimeChart } from "@/components/admin/time-chart";
import { SOLVERS_LIMIT, type AdminRange } from "@/config/admin";
import {
  getAdminPuzzle,
  getAdminPuzzleSeries,
  getAdminPuzzleSolvers,
  getAdminPuzzleStats,
  getAdminPuzzleTypes,
  getAdminTypePuzzles,
} from "@/lib/data/admin-puzzles";
import {
  getAdminPuzzleRatings,
  getAdminTypeRatings,
} from "@/lib/data/admin-feedback";

export async function PuzzleTypes({ range }: { range: AdminRange }) {
  const types = await settle("Puzzle types", getAdminPuzzleTypes(range));
  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">Puzzles, {rangeLabel(range)}</h2>
      <RangeNav days={range} path="/admin/puzzles" />
      <Read read={types}>
        {(rows) => (
          <BarList
            id="chart-admin-types-list"
            question="Which types are played?"
            rows={rows.map((row) => ({
              label: row.name,
              detail: `${row.puzzles} puzzles · ${row.starts} starts · ${row.solves} solves`,
              link: `/admin/puzzles/${row.key}?range=${range}`,
              bars: [
                { name: "Starts", value: row.starts, tone: "foreground" },
                { name: "Solves", value: row.solves, tone: "primary" },
              ],
            }))}
            note={`From play events, everyone. Open a type to rank its puzzles. ${PLAY_COUNTS}`}
            table={{
              caption: "Published puzzles, starts and solves per type",
              head: ["Type", "Puzzles", "Starts", "Solves"],
              rows: rows.map((r) => [r.name, r.puzzles, r.starts, r.solves]),
            }}
          />
        )}
      </Read>
    </div>
  );
}

/** Ratings are all time: they are not tied to the range. Players never see them. */
function RatingTiles({ liked, notForMe }: { liked: number; notForMe: number }) {
  const small = "font-display text-4xl font-bold";
  return (
    <dl className="grid grid-cols-3 gap-4">
      <Tile label="Liked">
        <Count value={liked} className={small} />
      </Tile>
      <Tile label="Not for me">
        <Count value={notForMe} className={small} />
      </Tile>
      <Tile label="Share liked">
        <dd className={small}>{percent(liked, liked + notForMe)}</dd>
        <dd className="text-xs font-semibold">of ratings, all time</dd>
      </Tile>
    </dl>
  );
}

export async function TypePuzzles({ typeKey, range }: { typeKey: string; range: AdminRange }) {
  const [result, ratings] = await Promise.all([
    settle("The type's puzzles", getAdminTypePuzzles(typeKey, range)),
    settle("Ratings", getAdminTypeRatings(typeKey)),
  ]);
  if (!result.failed && result.value.type === null) notFound();
  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">
        {result.failed ? "A type" : result.value.type?.name}, {rangeLabel(range)}
      </h2>
      <RangeNav days={range} path={`/admin/puzzles/${typeKey}`} />
      <PlayNote />
      <Read read={result}>
        {({ type, puzzles }) => (
          <AdminTable
            caption={`${type?.name}: puzzles by starts`}
            head={["Puzzle", "Level", "Starts", "Solves", "Completion"]}
            empty="No published puzzle of this type."
            rows={puzzles.map((row) => ({
              key: row.slug,
              cells: [
                <Link
                  key="link"
                  href={`/admin/puzzles/${typeKey}/${row.slug}?range=${range}`}
                  prefetch={false}
                  className={adminLink}
                >
                  {row.title}
                </Link>,
                row.difficulty,
                row.starts,
                row.solves,
                percent(row.solves, row.starts),
              ],
            }))}
          />
        )}
      </Read>
      <Read read={ratings}>
        {(rows) => (
          <>
            <RatingTiles
              liked={rows.reduce((sum, row) => sum + row.liked, 0)}
              notForMe={rows.reduce((sum, row) => sum + row.notForMe, 0)}
            />
            <AdminTable
              caption="Ratings by puzzle"
              head={["Puzzle", "Liked", "Not for me", "Share liked"]}
              empty="Nobody has rated a puzzle of this type."
              rows={rows.map((row) => ({
                key: row.slug,
                cells: [
                  <Link
                    key="link"
                    href={`/admin/puzzles/${typeKey}/${row.slug}?range=${range}`}
                    prefetch={false}
                    className={adminLink}
                  >
                    {row.title}
                  </Link>,
                  row.liked,
                  row.notForMe,
                  percent(row.liked, row.liked + row.notForMe),
                ],
              }))}
            />
          </>
        )}
      </Read>
      <p className="text-sm font-semibold">
        <Link href="/admin/puzzles" prefetch={false} className={adminLink}>
          All types
        </Link>
      </p>
    </div>
  );
}

export async function PuzzleView({
  typeKey,
  slug,
  range,
}: {
  typeKey: string;
  slug: string;
  range: AdminRange;
}) {
  const puzzle = await getAdminPuzzle(typeKey, slug);
  if (!puzzle) notFound();
  const now = new Date();
  const [series, stats, solvers, ratings] = await Promise.all([
    settle("Starts and solves over time", getAdminPuzzleSeries(puzzle.id, range, now)),
    settle("Completion, time and hints", getAdminPuzzleStats(puzzle.id, range, now)),
    settle("Accounts that solved it", getAdminPuzzleSolvers(puzzle.id)),
    settle("Ratings", getAdminPuzzleRatings(puzzle.id)),
  ]);
  const small = "font-display text-4xl font-bold";

  return (
    <div className="flex flex-col gap-8">
      <h2 className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
        {puzzle.title}
        <span className="block text-base font-light">
          {puzzle.typeName} · level {puzzle.difficulty}
        </span>
      </h2>
      <RangeNav days={range} path={`/admin/puzzles/${typeKey}/${slug}`} />
      <PlayNote />
      <PageFunnel path={`/puzzles/${typeKey}/${slug}`} range={range} />
      <Read read={stats}>
        {({ played, solved }) => (
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <Tile label="Starts">
              <Count value={played.starts} className={small} />
            </Tile>
            <Tile label="Solves">
              <Count value={played.solves} className={small} />
            </Tile>
            <Tile label="Completion rate">
              <dd className={small}>{percent(played.solves, played.starts)}</dd>
              <dd className="text-xs font-semibold">of starts, play events</dd>
            </Tile>
            <Tile label="Median solve time">
              <dd className={small}>
                {solved.medianMs === null ? "–" : formatDuration(solved.medianMs)}
              </dd>
              <dd className="text-xs font-semibold">accounts only, {solved.solves} solves</dd>
            </Tile>
            <Tile label="Hints used">
              <Count value={played.hints} className={small} />
              <dd className="text-xs font-semibold">
                {solved.hintsPerSolve === null ? "" : `${solved.hintsPerSolve} per account solve`}
              </dd>
            </Tile>
          </dl>
        )}
      </Read>
      <Read read={ratings}>{(row) => <RatingTiles {...row} />}</Read>
      <Read read={series}>
        {({ bucket, events, accounts }) => (
          <>
            <TimeChart
              id="chart-admin-puzzle-events"
              question="Starts and solves, everyone"
              ariaLabel={`Starts and solves from play events per ${bucket}.`}
              bucket={bucket}
              series={[
                { name: "Starts", tone: "foreground" },
                { name: "Solves", tone: "primary" },
              ]}
              points={events.map(({ day, starts, solves }) => ({ day, values: [starts, solves] }))}
              caption={`Starts and solves from play events per London ${bucket}`}
              note="Play events: signed in and signed out, and only from production."
            />
            <TimeChart
              id="chart-admin-puzzle-accounts"
              question="Starts and solves, accounts"
              ariaLabel={`Starts and solves by accounts per ${bucket}.`}
              bucket={bucket}
              series={[
                { name: "Started", tone: "foreground" },
                { name: "Solved", tone: "primary" },
              ]}
              points={accounts.map(({ day, starts, solves }) => ({ day, values: [starts, solves] }))}
              caption={`Starts and solves by accounts per London ${bucket}`}
              note="From attempts, so signed-in players only."
            />
          </>
        )}
      </Read>
      <Read read={solvers}>
        {(rows) => (
          <AdminTable
            caption={`Accounts that solved it, newest first (up to ${SOLVERS_LIMIT})`}
            head={["Account", "Solved", "Time", "Hints"]}
            empty="No account has solved it yet."
            rows={rows.map((row) => ({
              key: row.userId,
              cells: [
                <Link
                  key="link"
                  href={`/admin/accounts/${row.userId}`}
                  prefetch={false}
                  className={adminLink}
                >
                  {row.name}
                </Link>,
                formatStamp(row.completedAt),
                row.durationMs === null ? "–" : formatDuration(row.durationMs),
                row.hints,
              ],
            }))}
          />
        )}
      </Read>
      <p className="text-sm font-semibold">
        <Link href={`/admin/puzzles/${typeKey}`} prefetch={false} className={adminLink}>
          All {puzzle.typeName} puzzles
        </Link>
      </p>
    </div>
  );
}
