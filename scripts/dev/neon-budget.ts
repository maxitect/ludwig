export const DAY_MS = 86_400_000;
/** Neon suspends a compute after this long without a query, so each query keeps it awake this long. */
const SLEEP_MS = 5 * 60_000;

/** The rate so far in the period, and when the allowance runs out at it: null when the period ends first. */
export function projection({ used, allowance, start, end, now }: { used: number; allowance: number; start: Date; end: Date; now: Date }) {
  const perDay = used / Math.max((now.getTime() - start.getTime()) / DAY_MS, 1 / 24);
  const at = new Date(now.getTime() + (Math.max(allowance - used, 0) / perDay) * DAY_MS);
  return { perDay, runsOut: perDay > 0 && at < end ? at : null };
}

export type Span = [start: number, end: number];

export function union(spans: Span[]) {
  const merged: Span[] = [];
  for (const [start, end] of spans.toSorted((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

export function overlap(a: Span[], b: Span[]) {
  let total = 0;
  for (const [s, e] of a) for (const [p, q] of b) total += Math.max(0, Math.min(e, q) - Math.max(s, p));
  return total;
}

/**
 * Awake time each cause explains. `alone` is what would go if that cause were removed and the rest stayed, which
 * is what ranks them: causes that overlap hold each other's time.
 */
export function rank(touches: Map<string, number[]>, awake: Span[]) {
  const covered = (causes: string[]) =>
    overlap(union(causes.flatMap((cause) => touches.get(cause)!.map((at): Span => [at, at + SLEEP_MS]))), awake);
  const causes = [...touches.keys()];
  const total = covered(causes);
  return {
    total,
    causes: causes
      .map((cause) => ({
        cause,
        alone: total - covered(causes.filter((other) => other !== cause)),
        cover: covered([cause]),
        requests: touches.get(cause)!.length,
      }))
      .toSorted((a, b) => b.alone - a.alone),
  };
}

export type Request = {
  requestPath: string;
  requestMethod: string;
  responseStatusCode: number;
  source: string;
  cache: string;
};

/** What a logged production request asked of the database, or null when it needs no query. */
export function causeOf({ requestPath: path, requestMethod, responseStatusCode, source, cache }: Request) {
  if (source === "static" || responseStatusCode === 429) return null;
  if (path.startsWith("/api/events") || path.startsWith("/api/consent")) return "analytics and consent writes";
  if (path.startsWith("/api/")) return "other API routes";
  if (path.startsWith("/admin") || ["/casebook", "/desk", "/settings"].includes(path)) return "account and admin pages";
  const stale = cache === "STALE";
  if (path.includes("opengraph-image")) return stale || cache === "MISS" ? "share cards rendered or refreshed" : null;
  if (stale) return "cached pages refreshing";
  if (cache === "MISS") return "first render of a page not held";
  if (requestMethod === "POST" && cache === "BYPASS") return "play and quick play (Server Actions)";
  const dayKeyed = path === "/this-week" || path === "/gears" || /^\/puzzles\/[^/]+$/.test(path);
  return cache === "PRERENDER" && dayKeyed ? "lists read at request time" : null;
}
