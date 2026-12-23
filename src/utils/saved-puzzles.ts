import { SAVED_CACHE } from "./offline-cache";

/** The puzzles kept on this device, newest first, named as their pages are. */
export async function readSavedPuzzles() {
  const cache = await caches.open(SAVED_CACHE);
  const entries = await Promise.all(
    (await cache.keys()).map(async (request) => {
      const body = await (await cache.match(request))?.text();
      const attribute = body?.match(/data-offline-name="[^"]*"/)?.[0] ?? "";
      const name = new DOMParser()
        .parseFromString(`<i ${attribute}></i>`, "text/html")
        .querySelector("i")
        ?.getAttribute("data-offline-name");
      const path = new URL(request.url).pathname;
      return { path, title: name || path };
    }),
  );
  return entries.reverse();
}
