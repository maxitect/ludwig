import { OPENED_HEADER, SAVED_CACHE } from "./offline-cache";

/** The puzzles kept on this device, last opened first, named as their pages are. */
export async function readSavedPuzzles() {
  const cache = await caches.open(SAVED_CACHE);
  const entries = await Promise.all(
    (await cache.keys()).map(async (request) => {
      const page = await cache.match(request);
      const openedAt = Number(page?.headers.get(OPENED_HEADER) ?? 0);
      const body = await page?.text();
      const attribute = body?.match(/data-offline-name="[^"]*"/)?.[0] ?? "";
      const name = new DOMParser()
        .parseFromString(`<i ${attribute}></i>`, "text/html")
        .querySelector("i")
        ?.getAttribute("data-offline-name");
      const path = new URL(request.url).pathname;
      return { path, title: name || path, openedAt };
    }),
  );
  return entries.sort((a, b) => b.openedAt - a.openedAt);
}
