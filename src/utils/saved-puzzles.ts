import { SAVED_CACHE } from "./offline-cache";

/** The puzzles kept on this device, newest first, named as their pages are. */
export async function readSavedPuzzles() {
  const cache = await caches.open(SAVED_CACHE);
  const entries = await Promise.all(
    (await cache.keys()).map(async (request) => {
      const body = await (await cache.match(request))?.text();
      const tag = body?.match(/<title>[\s\S]*?<\/title>/)?.[0] ?? "";
      const title = new DOMParser().parseFromString(tag, "text/html").title;
      const path = new URL(request.url).pathname;
      return { path, title: title.replace(/ \| Ludwig$/, "") || path };
    }),
  );
  return entries.reverse();
}
