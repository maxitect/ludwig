import "server-only";
import { and, eq, like, lt, lte, sql } from "drizzle-orm";
import {
  EVENT_KINDS,
  EVENT_RETENTION_DAYS,
  EVENTS_LIMIT_PREFIX,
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
  | "kindKey"
  | "puzzleId"
  | "visitorId"
  | "signedIn"
  | "country"
  | "deviceType"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
>;

export async function upsertEventKinds(client: Client = db) {
  await client
    .insert(eventKinds)
    .values(
      EVENT_KINDS.map(({ key, takesPuzzle }, index) => ({
        key,
        takesPuzzle,
        sort: index + 1,
      })),
    )
    .onConflictDoUpdate({
      target: eventKinds.key,
      set: { takesPuzzle: sql`excluded.takes_puzzle`, sort: sql`excluded.sort` },
    });
}

/**
 * Stores one event. A visitor id that no longer has a row is stored as null rather than failing, and an event
 * for a puzzle that is not published stores nothing. Returns whether a row was written.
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
  await client.insert(events).values({
    ...rest,
    puzzleId,
    visitorId: visitorId
      ? sql`(select ${visitors.id} from ${visitors} where ${visitors.id} = ${visitorId})`
      : null,
  });
  return true;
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

/** Stops identified events and deletes the visitor, which sets its events' `visitor_id` to null. The records stay as proof. */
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

/** Replaces one London day's rollup with the raw rows of that day. Safe to run again. */
export async function rollUpDay(
  day: string | ReturnType<typeof sql>,
  client: Client = db,
) {
  await client.transaction(async (tx) => {
    await tx.delete(dailyEventCounts).where(eq(dailyEventCounts.day, sql`${day}::date`));
    await tx.execute(sql`
      insert into daily_event_counts (day, kind_key, type_key, utm_source, country, consented, signed_in, events)
      select ${day}::date, e.kind_key, p.type_key, e.utm_source,
             e.country, e.visitor_id is not null, e.signed_in, count(*)::integer
        from events e
        left join puzzles p on p.id = e.puzzle_id
       where e.occurred_at >= (${day}::date::timestamp at time zone 'Europe/London')
         and e.occurred_at < ((${day}::date + 1)::timestamp at time zone 'Europe/London')
       group by 1, 2, 3, 4, 5, 6, 7
    `);
  });
}

/** Complete London days that have raw events but no rollup, such as one a failed cron run left out. */
async function unrolledDays(client: Client) {
  const { rows } = await client.execute<{ day: string }>(sql`
    select distinct (occurred_at at time zone 'Europe/London')::date::text as day
      from events
     where occurred_at < (${londonToday}::timestamp at time zone 'Europe/London')
    except
    select day::text from daily_event_counts
  `);
  return rows.map(({ day }) => day);
}

/**
 * The 08:00 cron's analytics work: roll up yesterday and any earlier day a missed run left out, then delete raw events after 90 days, visitors and
 * consent records after 13 months, and stale limiter rows. Deleting a visitor nulls its events' `visitor_id`.
 */
export async function runAnalyticsRetention(client: Client = db) {
  await rollUpDay(londonYesterday, client);
  for (const day of await unrolledDays(client)) await rollUpDay(day, client);
  const eventsDeleted = await client
    .delete(events)
    .where(
      lt(events.occurredAt, sql`now() - interval '${sql.raw(String(EVENT_RETENTION_DAYS))} days'`),
    )
    .returning({ id: events.id });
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
    eventsDeleted: eventsDeleted.length,
    visitorsDeleted: visitorsDeleted.length,
    recordsDeleted: recordsDeleted.length,
  };
}
