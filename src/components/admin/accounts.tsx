import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDuration } from "@/utils/format-duration";
import { Count, Tile } from "@/components/casebook/stat-tiles";
import {
  AdminTable,
  Notice,
  RangeNav,
  Read,
  adminLink,
  formatCount,
  formatStamp,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import { BarList } from "@/components/admin/bar-list";
import { TimeChart } from "@/components/admin/time-chart";
import {
  ACCOUNT_ATTEMPTS_LIMIT,
  ACCOUNT_SORTS,
  ACCOUNTS_PAGE_SIZE,
  type AccountSort,
  type AdminRange,
} from "@/config/admin";
import {
  getAdminAccount,
  getAdminAccountAttempts,
  getAdminAccountList,
  getAdminAccountSolves,
  type AccountListQuery,
} from "@/lib/data/admin-accounts";

const SORT_LABEL: Record<AccountSort, string> = {
  created: "Created",
  name: "Name",
  email: "Email",
  session: "Last session",
  started: "Started",
  solved: "Solved",
};

/** Signing out and expiry delete the session row, so none held is not the same as never signed in. */
const lastSeen = (value: string | null) => (value ? formatStamp(value) : "None held");

const href = ({ q, sort, descending, page }: AccountListQuery) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  params.set("sort", sort);
  params.set("dir", descending ? "desc" : "asc");
  if (page > 1) params.set("page", String(page));
  return `/admin/accounts?${params}`;
};

export async function AccountList({ query }: { query: AccountListQuery }) {
  const list = await settle("Accounts", getAdminAccountList(query));
  return (
    <div className="flex flex-col gap-6">
      <h2 className="sr-only">Accounts</h2>
      <form method="get" action="/admin/accounts" role="search" className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 font-display text-sm font-bold tracking-[0.04em] uppercase">
          Search by name or email
          <input
            type="search"
            name="q"
            defaultValue={query.q}
            maxLength={100}
            className="w-72 max-w-full border-2 border-border bg-card px-2 py-1 font-sans text-base font-semibold normal-case focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </label>
        <input type="hidden" name="sort" value={query.sort} />
        <input type="hidden" name="dir" value={query.descending ? "desc" : "asc"} />
        <button
          type="submit"
          className="border-2 border-primary bg-primary px-3 py-1 font-display text-sm font-bold tracking-[0.04em] text-primary-foreground uppercase focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Search
        </button>
      </form>
      <nav aria-label="Sort" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <span className="font-display font-bold tracking-[0.04em] uppercase">Sort by</span>
        {ACCOUNT_SORTS.map((sort) => {
          const current = sort === query.sort;
          return (
            <Link
              key={sort}
              prefetch={false}
              href={href({ ...query, sort, descending: current ? !query.descending : sort !== "name" && sort !== "email", page: 1 })}
              aria-current={current ? "true" : undefined}
              className="border-2 border-border px-2 py-0.5 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground"
            >
              {SORT_LABEL[sort]}
              {current ? (query.descending ? " (high to low)" : " (low to high)") : ""}
            </Link>
          );
        })}
      </nav>
      <Read read={list}>
        {({ accounts, total }) => {
          const pages = Math.max(1, Math.ceil(total / ACCOUNTS_PAGE_SIZE));
          return (
            <>
              <AdminTable
                caption={`${formatCount(total)} ${total === 1 ? "account" : "accounts"}`}
                empty={query.q ? "No account matches that search." : "No accounts yet."}
                head={[
                  "Account",
                  "Created",
                  "Verified",
                  "Last session",
                  "Started",
                  "Solved",
                  "Last puzzle",
                  "Favourites",
                  "Streak",
                  "Emails",
                ]}
                rows={accounts.map((row) => ({
                  key: row.id,
                  cells: [
                    <Link key="link" href={`/admin/accounts/${row.id}`} prefetch={false} className={adminLink}>
                      {row.name}
                      <span className="block font-normal break-all">{row.email}</span>
                    </Link>,
                    formatStamp(row.createdAt),
                    row.emailVerified ? "Yes" : "No",
                    lastSeen(row.lastSession),
                    row.started,
                    row.solved,
                    row.lastPuzzle ? `${row.lastPuzzle} (${row.lastPuzzleType})` : "–",
                    row.favourites ?? "–",
                    row.streak,
                    [row.notifyDigest && "digest", row.notifyStreak && "nudge"].filter(Boolean).join(", ") || "none",
                  ],
                }))}
              />
              <nav aria-label="Pages" className="flex items-center gap-4 text-sm font-semibold">
                {query.page > 1 && (
                  <Link href={href({ ...query, page: query.page - 1 })} prefetch={false} className={adminLink}>
                    Previous
                  </Link>
                )}
                <span>
                  Page {query.page} of {pages}
                </span>
                {query.page < pages && (
                  <Link href={href({ ...query, page: query.page + 1 })} prefetch={false} className={adminLink}>
                    Next
                  </Link>
                )}
              </nav>
            </>
          );
        }}
      </Read>
    </div>
  );
}

export async function AccountView({ id, range }: { id: string; range: AdminRange }) {
  const account = await getAdminAccount(id);
  if (!account) notFound();
  const now = new Date();
  const [attempts, solves] = await Promise.all([
    settle("Attempts", getAdminAccountAttempts(id)),
    settle("Solves by type and over time", getAdminAccountSolves(id, range, now)),
  ]);
  const small = "font-display text-4xl font-bold";

  return (
    <div className="flex flex-col gap-8">
      <h2 className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
        {account.name}
        <span className="block text-base font-light break-all normal-case">{account.email}</span>
      </h2>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Tile label="Started">
          <Count value={account.started} className={small} />
        </Tile>
        <Tile label="Solved">
          <Count value={account.solved} className={small} />
        </Tile>
        <Tile label="Streak">
          <Count value={account.streak} className={small} />
          <dd className="text-xs font-semibold">longest {account.longestStreak}</dd>
        </Tile>
      </dl>
      <section className="flex flex-col gap-2 border-2 border-border bg-card p-4">
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">Details</h3>
        <dl className="grid gap-x-6 gap-y-1 text-sm font-semibold sm:grid-cols-2">
          {(
            [
              ["Created", formatStamp(account.createdAt)],
              ["Email verified", account.emailVerified ? "Yes" : "No"],
              ["Last session", lastSeen(account.lastSession)],
              ["Favourite types", account.favourites ?? "None"],
              ["Daily digest", account.notifyDigest ? "On" : "Off"],
              ["Streak nudge", account.notifyStreak ? "On" : "Off"],
              ["On the trail reminder list", account.onTrailList ? "Yes, by this email" : "No"],
              ["Drawer unlocks", "Not stored: a drawer opens from the solves above"],
            ] as const
          ).map(([term, value]) => (
            <div key={term} className="flex flex-col">
              <dt className="font-display font-light tracking-[0.04em] uppercase">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <Notice title="What can be tied to this account">
        Attempts, hints, checks and reveals are this account&apos;s own rows. Play events carry no
        account id when the player is signed in, only a flag, so they cannot be tied to one account
        and are not shown here.
      </Notice>
      <RangeNav days={range} path={`/admin/accounts/${id}`} />
      <h3 className="sr-only">Solves, {rangeLabel(range)}</h3>
      <Read read={solves}>
        {({ bucket, points, types }) => (
          <>
            <TimeChart
              id="chart-admin-account-solves"
              question="Solves over time"
              ariaLabel={`Solves per ${bucket}.`}
              bucket={bucket}
              series={[{ name: "Solves", tone: "primary" }]}
              points={points.map(({ day, solves: count }) => ({ day, values: [count] }))}
              caption={`Solves per London ${bucket}`}
            />
            <BarList
              id="chart-admin-account-types"
              question="Solves by type"
              rows={types.map((row) => ({
                label: row.name,
                detail: `${row.solved} of ${row.started} solved`,
                bars: [
                  { name: "Started", value: row.started, tone: "foreground" },
                  { name: "Solved", value: row.solved, tone: "primary" },
                ],
              }))}
              table={{
                caption: "Started and solved per type, all time",
                head: ["Type", "Started", "Solved"],
                rows: types.map((r) => [r.name, r.started, r.solved]),
              }}
            />
          </>
        )}
      </Read>
      <Read read={attempts}>
        {(rows) => (
          <AdminTable
            caption={`Attempts, newest first (up to ${ACCOUNT_ATTEMPTS_LIMIT})`}
            empty="This account has not started a puzzle."
            head={["Puzzle", "Type", "Started", "Solved", "Time", "Checks", "Reveals", "All hints"]}
            rows={rows.map((row) => ({
              key: `${row.typeKey}/${row.slug}`,
              cells: [
                <Link
                  key="link"
                  href={`/admin/puzzles/${row.typeKey}/${row.slug}`}
                  prefetch={false}
                  className={adminLink}
                >
                  {row.title}
                </Link>,
                row.typeName,
                formatStamp(row.startedAt),
                row.completedAt ? formatStamp(row.completedAt) : "Not yet",
                row.durationMs === null ? "–" : formatDuration(row.durationMs),
                row.checks,
                row.reveals,
                row.hints,
              ],
            }))}
          />
        )}
      </Read>
      <p className="text-sm font-semibold">
        <Link href="/admin/accounts" prefetch={false} className={adminLink}>
          All accounts
        </Link>
      </p>
    </div>
  );
}
