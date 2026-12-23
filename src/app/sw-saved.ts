/// <reference lib="esnext" />
/// <reference lib="webworker" />
import {
  BUILD_HEADER,
  isGuestResponseBody,
  isSolvePath,
  OLD_STATIC_CACHE,
  PICTURES_CACHE,
  PICTURES_HEADER,
  pictureUrls,
  SAVED_CACHE,
  SAVED_LIMIT,
  WEEK_SET_PATH,
} from "../utils/offline-cache";

const pathOf = (request: Request) => new URL(request.url).pathname;

/**
 * The solve pages kept on the device, oldest first out. Each is the worker's own request with the credentials
 * left off, so it is the signed-out page whoever is looking, and it is stored only if it carries the guest marker.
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
      const response = await fetch(url);
      if (response.status !== 200) throw new Error(`No picture at ${url}`);
      await cache.put(url, response);
    }
  }

  async function trim() {
    const cache = await caches.open(SAVED_CACHE);
    const keys = await cache.keys();
    for (const key of keys.slice(0, Math.max(0, keys.length - SAVED_LIMIT))) {
      await cache.delete(key);
    }
    const wanted = new Set<string>();
    for (const key of await cache.keys()) {
      const page = await cache.match(key);
      page?.headers.get(PICTURES_HEADER)?.split(" ").forEach((url) => wanted.add(url));
    }
    const pictures = await caches.open(PICTURES_CACHE);
    for (const key of await pictures.keys()) {
      if (!wanted.has(pathOf(key))) await pictures.delete(key);
    }
  }

  /** Whether `path` is kept once this returns. A copy already held stays until its replacement has arrived whole. */
  async function save(path: string, renew = false) {
    const cache = await caches.open(SAVED_CACHE);
    const held = await cache.match(path);
    if (!renew && held?.headers.get(BUILD_HEADER) === build) {
      // Opened again: it goes to the back of the line.
      await cache.delete(path);
      await cache.put(path, held);
      return true;
    }
    try {
      const response = await fetch(path, { credentials: "omit", redirect: "manual" });
      if (response.status === 404) {
        await cache.delete(path);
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
        [PICTURES_HEADER]: pictures.join(" "),
      });
      await cache.delete(path);
      await cache.put(path, new Response(body, { headers }));
      await trim();
      return true;
    } catch {
      return held !== undefined;
    }
  }

  async function keep(paths: string[], renew?: boolean) {
    const kept: string[] = [];
    for (const path of paths.filter(isSolvePath)) {
      if (await inTurn(() => save(path, renew))) kept.push(path);
    }
    return kept;
  }

  return {
    keep,

    async keepWeek() {
      try {
        const response = await fetch(WEEK_SET_PATH, { credentials: "omit" });
        if (!response.ok) return [];
        const { paths } = (await response.json()) as { paths: string[] };
        return await keep(paths);
      } catch {
        return [];
      }
    },

    /** Fetches again every copy an earlier build made, then lets that build's scripts go. */
    async refresh() {
      const cache = await caches.open(SAVED_CACHE);
      const stale: string[] = [];
      for (const key of await cache.keys()) {
        const page = await cache.match(key);
        if (page?.headers.get(BUILD_HEADER) !== build) stale.push(pathOf(key));
      }
      await keep(stale);
      for (const key of await cache.keys()) {
        const page = await cache.match(key);
        if (page?.headers.get(BUILD_HEADER) !== build) return;
      }
      await caches.delete(OLD_STATIC_CACHE);
    },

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
          if (response) await old.put(path, response);
        }
      }
    },
  };
}
