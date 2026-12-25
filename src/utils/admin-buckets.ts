import type { AdminBucket } from "@/config/admin";
import { addDays } from "@/utils/london-time";

/** The first day of the day, ISO week (Monday) or month a `YYYY-MM-DD` date falls in. */
export function bucketStart(day: string, bucket: AdminBucket) {
  if (bucket === "day") return day;
  if (bucket === "month") return `${day.slice(0, 8)}01`;
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

function nextBucket(start: string, bucket: AdminBucket) {
  if (bucket === "day") return addDays(start, 1);
  if (bucket === "week") return addDays(start, 7);
  const [year, month] = start.split("-").map(Number);
  return month === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(month + 1).padStart(2, "0")}-01`;
}

/** Every bucket start from the one containing `start` to the one containing `end`. */
export function bucketStarts(start: string, end: string, bucket: AdminBucket) {
  const last = bucketStart(end, bucket);
  const starts: string[] = [];
  for (let at = bucketStart(start, bucket); at <= last; at = nextBucket(at, bucket)) {
    starts.push(at);
  }
  return starts;
}

/** `part` of `whole` as a whole percentage, or null for an empty bucket, which a chart shows as a gap. */
export const sharePercent = (part: number, whole: number) =>
  whole === 0 ? null : Math.round((part / whole) * 100);

const isPartial = (end: string, bucket: AdminBucket) =>
  bucketStart(addDays(end, 1), bucket) === bucketStart(end, bucket);

/** The points a chart draws: the last bucket is left off when it runs on past `end`, so it does not read as a fall. */
export function completeBuckets<T>(points: T[], end: string, bucket: AdminBucket) {
  return isPartial(end, bucket) && points.length > 1 ? points.slice(0, -1) : points;
}

/** The sentence a chart adds when `completeBuckets` leaves a bucket off, else empty. */
export function partialNote(points: unknown[], end: string, bucket: AdminBucket) {
  return completeBuckets(points, end, bucket).length < points.length
    ? ` The last ${bucket} is part-filled, so it is left off the chart. Totals still count it.`
    : "";
}
