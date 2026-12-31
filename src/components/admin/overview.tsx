import Link from "next/link";
import { plural } from "@/components/casebook/chart-model";
import { Count, Tile } from "@/components/casebook/stat-tiles";
import {
  Notice,
  PLAY_COUNTS,
  PlayNote,
  RangeNav,
  Read,
  adminLink,
  formatCount,
  percent,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import { BarList } from "@/components/admin/bar-list";
import { CountBrowser } from "@/components/admin/count-browser";
import { InstalledApp } from "@/components/admin/installed-app";
import { ReasonsToReturn } from "@/components/admin/reasons-to-return";
import { TimeChart } from "@/components/admin/time-chart";
import type { AdminRange } from "@/config/admin";
import { sharePercent } from "@/utils/admin-buckets";
import { getAdminTiles } from "@/lib/data/admin";
import {
  getAdminAccountSeries,
  getAdminAccountTotals,
  getAdminConsentSeries,
  getAdminEmails,
  getAdminTrail,
} from "@/lib/data/admin-overview";

export async function Overview({ range }: { range: AdminRange }) {
  const now = new Date();
  const [tiles, accounts, series, consent, trail, emails] = await Promise.all([
    settle("Totals", getAdminTiles(range, now)),
    settle("Accounts", getAdminAccountTotals()),
    settle("New and active accounts", getAdminAccountSeries(range, now)),
    settle("Consent rate", getAdminConsentSeries(range, now)),
    settle("The trail", getAdminTrail(range, now)),
    settle("Emails", getAdminEmails(range, now)),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">Overview, {rangeLabel(range)}</h2>
      <CountBrowser />
      <RangeNav days={range} path="/admin" />
      <Read read={tiles}>
        {(value) => (
          <>
            <TileGrid tiles={value} accounts={accounts.failed ? null : accounts.value} />
            <PlayNote />
            {value.starts + value.solves + value.hints + value.shares === 0 && (
              <Notice title="No events yet">
                Nothing was played in this range. Events are recorded on production only.
              </Notice>
            )}
          </>
        )}
      </Read>
      <Read read={series}>
        {({ bucket, points }) => (
          <TimeChart
            id="chart-admin-accounts"
            question="New and active accounts"
            ariaLabel={`New accounts and active accounts per ${bucket}.`}
            bucket={bucket}
            series={[
              { name: "Active accounts", tone: "foreground" },
              { name: "New accounts", tone: "primary" },
            ]}
            points={points.map(({ day, active, created }) => ({ day, values: [active, created] }))}
            caption={`New and active accounts per London ${bucket}`}
            note="Active means the account started or solved a puzzle in the period. New is by the day the account was created."
          />
        )}
      </Read>
      <Read read={consent}>
        {({ bucket, points }) => (
          <TimeChart
            id="chart-admin-consent"
            question="How many plays come from visitors who accepted?"
            ariaLabel={`Share of starts and solves from consenting visitors per ${bucket}.`}
            bucket={bucket}
            percent
            series={[{ name: "Consenting", tone: "primary" }]}
            points={points.map(({ day, consented, play }) => ({
              day,
              values: [sharePercent(consented, play)],
            }))}
            caption={`Share of starts and solves from consenting visitors per London ${bucket}`}
            note="A bucket with no plays is a gap. Someone who rejects leaves no identifier, so this is read from play events. A day keeps the consent its plays had when it was counted, the next morning, even if that is withdrawn later."
          />
        )}
      </Read>
      <InstalledApp range={range} now={now} />
      <ReasonsToReturn range={range} now={now} />
      <Read read={trail}>{(value) => <TrailBars trail={value} />}</Read>
      <Read read={emails}>{(value) => <EmailBars emails={value} />}</Read>
    </div>
  );
}

function TileGrid({
  tiles,
  accounts,
}: {
  tiles: Awaited<ReturnType<typeof getAdminTiles>>;
  accounts: Awaited<ReturnType<typeof getAdminAccountTotals>> | null;
}) {
  const small = "font-display text-4xl font-bold";
  const more = (href: string, text: string) => (
    <dd className="text-xs font-semibold">
      <Link href={href} prefetch={false} className={adminLink}>
        {text}
      </Link>
    </dd>
  );
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      <Tile label="Starts">
        <Count value={tiles.starts} className={small} />
        {more("/admin/play", "Play in detail")}
      </Tile>
      <Tile label="Solves">
        <Count value={tiles.solves} className={small} />
        {more("/admin/puzzles", "Puzzles")}
      </Tile>
      <Tile label="Hints">
        <Count value={tiles.hints} className={small} />
      </Tile>
      <Tile label="Shares">
        <Count value={tiles.shares} className={small} />
      </Tile>
      <Tile label="New accounts">
        <Count value={tiles.newAccounts} className={small} />
        {more("/admin/accounts?sort=created&dir=desc", "The accounts list")}
      </Tile>
      <Tile label="Accounts">
        {accounts ? (
          <>
            <Count value={accounts.accounts} className={small} />
            <dd className="text-xs font-semibold">{formatCount(accounts.verified)} verified</dd>
          </>
        ) : (
          <dd className={small}>–</dd>
        )}
      </Tile>
      <Tile label="From consenting visitors">
        <dd className={small}>{percent(tiles.consentedPlay, tiles.play)}</dd>
        <dd className="text-xs font-semibold">of starts and solves</dd>
      </Tile>
    </dl>
  );
}

function TrailBars({ trail }: { trail: Awaited<ReturnType<typeof getAdminTrail>> }) {
  const { reminders } = trail;
  return (
    <BarList
      id="chart-admin-trail"
      question="How far do players get along the trail?"
      rows={trail.steps.map((step) => ({
        label: `${step.step}. ${step.title}`,
        detail: `${step.starts} starts · ${step.solves} solves`,
        link: `/admin/puzzles/${step.typeKey}/${step.slug}`,
        bars: [
          { name: "Starts", value: step.starts, tone: "foreground" },
          { name: "Solves", value: step.solves, tone: "primary" },
        ],
      }))}
      note={`${PLAY_COUNTS} The reminder list holds ${plural(reminders.signedUp, "address", "addresses")}: ${reminders.confirmed} confirmed, ${reminders.reminded} reminded. Addresses are never shown.`}
      table={{
        caption: "Starts and solves per trail step",
        head: ["Step", "Starts", "Solves"],
        rows: trail.steps.map((step) => [step.title, step.starts, step.solves]),
      }}
    />
  );
}

function EmailBars({ emails }: { emails: Awaited<ReturnType<typeof getAdminEmails>> }) {
  const rows = [
    ["Trail reminders sent", emails.reminders],
    ["Daily digests (latest per account)", emails.digests],
    ["Streak nudges (latest per account)", emails.nudges],
  ] as const;
  return (
    <BarList
      id="chart-admin-emails"
      question="Which emails went out?"
      rows={rows.map(([label, value]) => ({
        label,
        detail: String(value),
        bars: [{ name: label, value, tone: "foreground" }],
      }))}
      note="Only the trail reminder's send is recorded in full. For the digest and the nudge the database holds each account's latest send, so earlier ones in the range are not counted."
      table={{
        caption: "Emails sent in the range, where a send is recorded",
        head: ["Email", "Sent"],
        rows: rows.map(([label, value]) => [label, value]),
      }}
    />
  );
}
