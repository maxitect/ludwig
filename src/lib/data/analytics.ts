import "server-only";
import { and, eq, gte, like, lt, lte, sql } from "drizzle-orm";
import type { JourneyRow } from "@/utils/journey";
import {
  EVENT_KINDS,
  EVENTS_LIMIT_PREFIX,
  NOTICE_VERSION,
  VISITOR_RETENTION_MONTHS,
} from "@/config/analytics";
import { db } from "@/db";
import {
  consentRecords,
  dailyEventCounts,
  eventKinds,
  events,
  puzzles,
  rateLimit,
  visitors,
} from "@/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
/** The pool, or a transaction when a caller needs several writes to stand or fall together. */
type Client = typeof db | Transaction;

type EventInsert = typeof events.$inferInsert;
export type NewEvent = Pick<
  EventInsert,
  | "id"
  | "kindKey"
  | "puzzleId"
  | "visitorId"
  | "signedIn"
  | "country"
  | "deviceType"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
  | "standalone"
>;

export async function upsertEventKinds(client: Client = db) {
  await client
    .insert(eventKinds)
    .values(
      EVENT_KINDS.map((kind, index) => ({ ...kind, sort: index + 1 })),
    )
    .onConflictDoUpdate({
      target: eventKinds.key,
      set: {
        takesPuzzle: sql`excluded.takes_puzzle`,
        takesUtm: sql`excluded.takes_utm`,
        takesVisitor: sql`excluded.takes_visitor`,
        takesPath: sql`excluded.takes_path`,
        takesReferrer: sql`excluded.takes_referrer`,
        sort: sql`excluded.sort`,
      },
    });
}

/** The visitor's row, only where it has accepted the current notice: an ID under an older one is not used. */
const consented = (visitorId: string) =>
  and(
    eq(visitors.id, visitorId),
    sql`exists (select 1 from ${consentRecords} where ${and(
      eq(consentRecords.visitorId, visitors.id),
      eq(consentRecords.decision, "granted"),
      gte(consentRecords.noticeVersion, NOTICE_VERSION),
    )})`,
  );

/**
 * Stores one event. A visitor id without consent to the current notice is stored as null rather than failing, and an event
 * for a puzzle that is not published stores nothing. An id already stored is the same event sent again, and adds nothing.
 * Returns whether the event is stored.
 */
export async function recordEvent(event: NewEvent, client: Client = db) {
  const { visitorId, puzzleId, ...rest } = event;
  if (puzzleId) {
    const [published] = await client
      .select({ id: puzzles.id })
      .from(puzzles)
      .where(and(eq(puzzles.id, puzzleId), lte(puzzles.publishedAt, sql`now()`)));
    if (!published) return false;
  }
  await client
    .insert(events)
    .values({
      ...rest,
      puzzleId,
      visitorId: visitorId
        ? sql`(select ${visitors.id} from ${visitors} where ${consented(visitorId)})`
        : null,
    })
    .onConflictDoNothing({ target: events.id });
  return true;
}

/**
 * Stores a visit's entry and page steps in one insert, with the times the client recorded. Nothing is stored for a
 * visitor without consent to the current notice (they withdrew, have not answered it, or the grant never arrived). Returns whether anything was written.
 */
export async function recordJourney(
  visitorId: string,
  rows: JourneyRow[],
  context: Pick<NewEvent, "signedIn" | "country" | "deviceType" | "standalone">,
  client: Client = db,
) {
  if (rows.length === 0) return true;
  return client.transaction(async (tx) => {
    const [visitor] = await tx
      .select({ id: visitors.id })
      .from(visitors)
      .where(consented(visitorId))
      .for("key share");
    if (!visitor) return false;
    await tx
      .insert(events)
      .values(rows.map((row) => ({ ...row, ...context, visitorId })));
    return true;
  });
}

/** Adds the visitor, or restarts its 13 months when it accepts again (the cookie is set afresh too), and records the grant. */
export async function grantConsent(
  visitorId: string,
  noticeVersion: number,
  client: Client = db,
) {
  await client.transaction(async (tx) => {
    await tx
      .insert(visitors)
      .values({ id: visitorId })
      .onConflictDoUpdate({ target: visitors.id, set: { consentedAt: sql`now()` } });
    await tx
      .insert(consentRecords)
      .values({ visitorId, noticeVersion, decision: "granted" });
  });
}

/** Stops identified events and deletes the visitor: its entries and page steps go with it (a trigger), and its other events keep their data with `visitor_id` set to null. The records stay as proof. */
export async function withdrawConsent(
  visitorId: string,
  noticeVersion: number,
  client: Client = db,
) {
  await client.transaction(async (tx) => {
    const deleted = await tx
      .delete(visitors)
      .where(eq(visitors.id, visitorId))
      .returning({ id: visitors.id });
    if (deleted.length === 0) return;
    await tx
      .insert(consentRecords)
      .values({ visitorId, noticeVersion, decision: "withdrawn" });
  });
}

/** Erasure: the visitor's events, consent records and row, none of it kept. */
export async function forgetVisitor(visitorId: string, client: Client = db) {
  await client.transaction(async (tx) => {
    await tx.delete(events).where(eq(events.visitorId, visitorId));
    await tx
      .delete(consentRecords)
      .where(eq(consentRecords.visitorId, visitorId));
    await tx.delete(visitors).where(eq(visitors.id, visitorId));
  });
}

const londonToday = sql`(now() at time zone 'Europe/London')::date`;
const londonYesterday = sql`(${londonToday} - 1)`;

/** Replaces one London day's rollup with the raw rows of that day. Safe to run again. Entries and page steps are not rolled up: with no path column they would be daily totals that answer nothing. */
export async function rollUpDay(
  day: string | ReturnType<typeof sql>,
  client: Client = db,
) {
  await client.transaction(async (tx) => {
    await tx.delete(dailyEventCounts).where(eq(dailyEventCounts.day, sql`${day}::date`));
    await tx.execute(sql`
      insert into daily_event_counts (day, kind_key, type_key, utm_source, country, consented, signed_in, standalone, events)
      select ${day}::date, e.kind_key, p.type_key, e.utm_source,
             e.country, e.visitor_id is not null, e.signed_in, e.standalone, count(*)::integer
        from events e
        join event_kinds k on k.key = e.kind_key and not k.takes_path
        left join puzzles p on p.id = e.puzzle_id
       where e.occurred_at >= (${day}::date::timestamp at time zone 'Europe/London')
         and e.occurred_at < ((${day}::date + 1)::timestamp at time zone 'Europe/London')
       group by 1, 2, 3, 4, 5, 6, 7, 8
    `);
  });
}

/** Complete London days that have raw events but no rollup, such as one a failed cron run left out. */
async function unrolledDays(client: Client) {
  const { rows } = await client.execute<{ day: string }>(sql`
    select distinct (e.occurred_at at time zone 'Europe/London')::date::text as day
      from events e
      join event_kinds k on k.key = e.kind_key and not k.takes_path
     where e.occurred_at < (${londonToday}::timestamp at time zone 'Europe/London')
    except
    select day::text from daily_event_counts
  `);
  return rows.map(({ day }) => day);
}

/**
 * The 08:00 cron's analytics work: roll up yesterday and any earlier day a missed run left out, then delete visitors and
 * consent records after 13 months, and stale limiter rows. Raw events are kept, so any range can be answered; deleting
 * a visitor nulls its play events' `visitor_id` and deletes its entries and page steps.
 */
export async function runAnalyticsRetention(client: Client = db) {
  await rollUpDay(londonYesterday, client);
  for (const day of await unrolledDays(client)) await rollUpDay(day, client);
  const visitorCutoff = sql`now() - interval '${sql.raw(String(VISITOR_RETENTION_MONTHS))} months'`;
  const visitorsDeleted = await client
    .delete(visitors)
    .where(lt(visitors.consentedAt, visitorCutoff))
    .returning({ id: visitors.id });
  const recordsDeleted = await client
    .delete(consentRecords)
    .where(lt(consentRecords.recordedAt, visitorCutoff))
    .returning({ id: consentRecords.id });
  await client
    .delete(rateLimit)
    .where(
      and(
        like(rateLimit.key, `${EVENTS_LIMIT_PREFIX}%`),
        lt(rateLimit.lastRequest, Date.now() - 60 * 60 * 1000),
      ),
    );
  return {
    visitorsDeleted: visitorsDeleted.length,
    recordsDeleted: recordsDeleted.length,
  };
}
