/// <reference lib="esnext" />
/// <reference lib="webworker" />
import {
  asSavedCopy,
  BUILD_HEADER,
  FETCHED_HEADER,
  isGuestResponseBody,
  isSolvePath,
  NOTICE_HEADER,
  OLD_STATIC_CACHE,
  OPENED_HEADER,
  PICTURES_CACHE,
  PICTURES_HEADER,
  pictureUrls,
  REFRESH_LIMIT,
  SAVED_CACHE,
  SAVED_LIMIT,
  WEEK_SET_PATH,
} from "../utils/offline-cache";
import { NOTICE_VERSION } from "../config/analytics";
import { londonDate } from "../utils/london-time";

const DAY_MS = 86_400_000;
/** A request that hangs would hold up the ones behind it, and a waiting worker's activation. */
const FETCH_TIMEOUT_MS = 30_000;

const pathOf = (request: Request) => new URL(request.url).pathname;
const timeOf = (response: Response, header: string) => Number(response.headers.get(header) ?? 0);

function withHeader(response: Response, name: string, value: string) {
  const headers = new Headers(response.headers);
  headers.set(name, value);
  return new Response(response.body, { headers });
}

async function readCopies() {
  const cache = await caches.open(SAVED_CACHE);
  const copies: { path: string; page: Response }[] = [];
  for (const key of await cache.keys()) {
    const page = await cache.match(key);
    if (page) copies.push({ path: pathOf(key), page });
  }
  return copies;
}

/**
 * The solve pages kept on the device, the longest unopened out first. Each is the worker's own request with the
 * credentials left off, so it is the signed-out page whoever is looking, and it is stored only if it carries the
 * guest marker.
 */
export function createSavedPuzzles(build: string) {
  /** One change to the cache at a time, so the cap holds. */
  let queue: Promise<unknown> = Promise.resolve();
  function inTurn<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  }

  async function savePictures(urls: string[], renew: boolean) {
    const cache = await caches.open(PICTURES_CACHE);
    for (const url of urls) {
      if (!renew && (await cache.match(url))) continue;
      const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      if (response.status !== 200) throw new Error(`No picture at ${url}`);
      await cache.put(url, response);
    }
  }

  async function trim() {
    const cache = await caches.open(SAVED_CACHE);
    const copies = await readCopies();
    copies.sort((a, b) => timeOf(b.page, OPENED_HEADER) - timeOf(a.page, OPENED_HEADER));
    for (const { path } of copies.splice(SAVED_LIMIT)) await cache.delete(path);
    const wanted = new Set(copies.flatMap(({ page }) => page.headers.get(PICTURES_HEADER)?.split(" ") ?? []));
    const pictures = await caches.open(PICTURES_CACHE);
    for (const key of await pictures.keys()) {
      if (!wanted.has(pathOf(key))) await pictures.delete(key);
    }
  }

  /** Fetches `path` and keeps it. A copy already held stays until its replacement has arrived whole. */
  async function fetchCopy(path: string, held: Response | undefined, openedAt: number) {
    const cache = await caches.open(SAVED_CACHE);
    try {
      const response = await fetch(path, {
        credentials: "omit",
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (response.status === 404 || response.type === "opaqueredirect") {
        await cache.delete(path);
        await trim();
        return false;
      }
      if (response.status !== 200 || response.type !== "basic") return held !== undefined;
      const body = await response.text();
      if (!isGuestResponseBody(body) || !body.includes("</html>")) return held !== undefined;
      const pictures = pictureUrls(body);
      await savePictures(pictures, held !== undefined);
      const headers = new Headers({
        "content-type": response.headers.get("content-type") ?? "text/html; charset=utf-8",
        [BUILD_HEADER]: build,
        [NOTICE_HEADER]: String(NOTICE_VERSION),
        [PICTURES_HEADER]: pictures.join(" "),
        [FETCHED_HEADER]: String(Date.now()),
        [OPENED_HEADER]: String(openedAt),
      });
      await cache.put(path, new Response(asSavedCopy(body), { headers }));
      await trim();
      return true;
    } catch {
      return held !== undefined;
    }
  }

  /** Whether `path` is kept once this returns. `daily` is for a page that changes at midnight. */
  async function open(path: string, daily = false) {
    const cache = await caches.open(SAVED_CACHE);
    const held = await cache.match(path);
    const current =
      held?.headers.get(BUILD_HEADER) === build &&
      (!daily || londonDate(new Date(timeOf(held, FETCHED_HEADER))) === londonDate(new Date()));
    if (!held || !current) return fetchCopy(path, held, Date.now());
    await cache.put(path, withHeader(held, OPENED_HEADER, String(Date.now())));
    return true;
  }

  async function keep(paths: string[], daily?: boolean) {
    const kept: string[] = [];
    for (const path of paths.filter(isSolvePath)) {
      if (await inTurn(() => open(path, daily))) kept.push(path);
    }
    return kept;
  }

  /** Drops the old scripts that no copy needs: those last precached before the oldest stale copy was fetched. */
  async function dropOldScripts() {
    const stale = (await readCopies()).filter(({ page }) => page.headers.get(BUILD_HEADER) !== build);
    if (stale.length === 0) return caches.delete(OLD_STATIC_CACHE);
    const oldest = Math.min(...stale.map(({ page }) => timeOf(page, FETCHED_HEADER)));
    const old = await caches.open(OLD_STATIC_CACHE);
    for (const key of await old.keys()) {
      const script = await old.match(key);
      if (script && timeOf(script, FETCHED_HEADER) < oldest) await old.delete(key);
    }
  }

  return {
    keep,

    async keepWeek() {
      try {
        const response = await fetch(WEEK_SET_PATH, {
          credentials: "omit",
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        if (!response.ok) return [];
        const { paths } = (await response.json()) as { paths: string[] };
        return await keep(paths);
      } catch {
        return [];
      }
    },

    /**
     * Fetches again the copies an earlier build made, longest unfetched first. Deploys can be many in a day, so no copy
     * is fetched twice in one and no more than `REFRESH_LIMIT` are; the rest still open with their old scripts.
     */
    refresh: () =>
      inTurn(async () => {
        const since = Date.now() - DAY_MS;
        const copies = await readCopies();
        const recent = copies.filter(({ page }) => timeOf(page, FETCHED_HEADER) > since).length;
        const due = copies
          .filter(({ page }) => page.headers.get(BUILD_HEADER) !== build && timeOf(page, FETCHED_HEADER) <= since)
          .sort((a, b) => timeOf(a.page, FETCHED_HEADER) - timeOf(b.page, FETCHED_HEADER))
          .slice(0, Math.max(0, REFRESH_LIMIT - recent));
        const cache = await caches.open(SAVED_CACHE);
        for (const { path, page } of due) {
          await fetchCopy(path, page, timeOf(page, OPENED_HEADER));
          const copy = await cache.match(path);
          // Out of reach: the next page load tries again.
          if (copy && copy.headers.get(BUILD_HEADER) !== build) break;
        }
        await dropOldScripts();
      }),

    /** Run while installing, before this build's activation drops the last one's scripts from the precache. */
    async keepOldScripts() {
      const pages = await caches.open(SAVED_CACHE);
      if ((await pages.keys()).length === 0) return;
      const old = await caches.open(OLD_STATIC_CACHE);
      for (const name of await caches.keys()) {
        if (!name.includes("precache")) continue;
        const precache = await caches.open(name);
        for (const request of await precache.keys()) {
          const path = pathOf(request);
          if (!path.startsWith("/_next/static/")) continue;
          const response = await precache.match(request);
          if (response) await old.put(path, withHeader(response, FETCHED_HEADER, String(Date.now())));
        }
      }
    },
  };
}
