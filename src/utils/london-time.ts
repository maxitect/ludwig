const offsetFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  timeZoneName: "shortOffset",
});

function londonOffsetMinutes(at: Date) {
  const name = offsetFormat
    .formatToParts(at)
    .find((part) => part.type === "timeZoneName")?.value;
  const [, hours = "0"] = /^GMT([+-]\d+)?$/.exec(name ?? "") ?? [];
  return Number(hours) * 60;
}

const londonDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/London",
});

const DAY_MS = 86_400_000;

/** Whether a `YYYY-MM-DD` calendar date is a Monday. */
export function isMonday(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay() === 1;
}

/** The `YYYY-MM-DD` of the Monday (00:00 Europe/London) that starts the week containing `at`. */
export function londonWeekStart(at: Date) {
  const today = new Date(`${londonDateFormat.format(at)}T00:00:00Z`);
  const sinceMonday = (today.getUTCDay() + 6) % 7;
  return new Date(today.getTime() - sinceMonday * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** The instant a `YYYY-MM-DD` calendar date starts in Europe/London. */
export function londonMidnight(date: string) {
  const utcMidnight = new Date(`${date}T00:00:00Z`);
  return new Date(
    utcMidnight.getTime() - londonOffsetMinutes(utcMidnight) * 60_000,
  );
}

/** The `YYYY-MM-DD` calendar date in Europe/London at the instant `at`. */
export function londonDate(at: Date) {
  return londonDateFormat.format(at);
}

/** The `YYYY-MM-DD` calendar date `days` days after `date`. */
export function addDays(date: string, days: number) {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** Whole days from 1970-01-01 to a `YYYY-MM-DD` calendar date. */
export function daysSinceEpoch(date: string) {
  return new Date(`${date}T00:00:00Z`).getTime() / DAY_MS;
}

/** Next.js leaves a cache out of prerenders when its `expire` is under 5 minutes or its `stale` under 30 seconds. */
const PRERENDER_MIN_EXPIRE = 300;
const PRERENDER_MIN_STALE = 30;
const CLIENT_STALE_SECONDS = 300;

/**
 * A `cacheLife` profile that ends at the next London midnight, so a list that includes dailies shows the new day's
 * from 00:00 and is rebuilt once a day. Built in the last five minutes before midnight, it is served once more after
 * midnight while it rebuilds, so it stays in the prerender.
 */
export function untilLondonMidnight(now: Date) {
  const midnight = londonMidnight(addDays(londonDate(now), 1));
  const revalidate = Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / 1000));
  return {
    stale: Math.max(PRERENDER_MIN_STALE, Math.min(CLIENT_STALE_SECONDS, revalidate)),
    revalidate,
    expire: Math.max(PRERENDER_MIN_EXPIRE, revalidate + 1),
  };
}
