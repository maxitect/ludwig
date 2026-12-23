/// <reference lib="esnext" />
/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  type RuntimeCaching,
  Serwist,
  type SerwistPlugin,
} from "serwist";
import { NOTICE_VERSION } from "../config/analytics";
import {
  isCacheablePublicPath,
  isGuestResponseBody,
  isSolvePath,
  NOTICE_HEADER,
  OLD_STATIC_CACHE,
  PICTURES_CACHE,
  SAVED_CACHE,
  withoutNotice,
  type WorkerMessage,
  type WorkerReply,
} from "../utils/offline-cache";
import { createSavedPuzzles } from "./sw-saved";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const pagesCache = "pages";

const manifest = self.__SW_MANIFEST;
/** The `/offline` entry's revision is the build's id. */
const build =
  manifest
    ?.map((entry) => (typeof entry === "string" ? null : entry))
    .find((entry) => entry?.url === "/offline")?.revision ?? "";

const saved = createSavedPuzzles(build);

/** Reads a cache without ever writing to it: what is in it is put there by `saved`. */
const readOnly: SerwistPlugin = { cacheWillUpdate: async () => null };

const hideOldNotice: SerwistPlugin = {
  cachedResponseWillBeUsed: async ({ cachedResponse }) => {
    if (!cachedResponse || cachedResponse.headers.get(NOTICE_HEADER) === String(NOTICE_VERSION)) return cachedResponse;
    return new Response(withoutNotice(await cachedResponse.text()), { headers: cachedResponse.headers });
  },
};

const requireGuestBody: SerwistPlugin = {
  cacheWillUpdate: async ({ response }) => {
    if (response.status !== 200 || response.type !== "basic") return null;
    const body = await response.clone().text();
    return isGuestResponseBody(body) ? response : null;
  },
};

/** No network timeout: a timeout would hand a signed-in visitor on a slow link the cached signed-out copy. */
const runtimeCaching: RuntimeCaching[] = [
  {
    matcher: ({ request, url, sameOrigin }) =>
      sameOrigin &&
      request.mode === "navigate" &&
      isCacheablePublicPath(url.pathname),
    handler: new NetworkFirst({
      cacheName: pagesCache,
      plugins: [requireGuestBody, new ExpirationPlugin({ maxEntries: 64 })],
      matchOptions: { ignoreVary: true },
    }),
  },
  {
    matcher: ({ request, url, sameOrigin }) =>
      sameOrigin && request.mode === "navigate" && isSolvePath(url.pathname),
    handler: new NetworkFirst({
      cacheName: SAVED_CACHE,
      plugins: [readOnly, hideOldNotice],
      matchOptions: { ignoreVary: true, ignoreSearch: true },
    }),
  },
  {
    matcher: ({ request }) => request.mode === "navigate",
    handler: new NetworkOnly(),
  },
  {
    matcher: ({ url, sameOrigin }) =>
      sameOrigin && /^\/(spot|scene)-difference\//.test(url.pathname),
    handler: new NetworkFirst({
      cacheName: PICTURES_CACHE,
      plugins: [readOnly],
      matchOptions: { ignoreVary: true },
    }),
  },
  {
    matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/_next/static/"),
    handler: new CacheFirst({
      cacheName: OLD_STATIC_CACHE,
      plugins: [readOnly],
      matchOptions: { ignoreVary: true },
    }),
  },
];

const serwist = new Serwist({
  precacheEntries: manifest,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching,
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

self.addEventListener("install", (event) => {
  // Not worth failing the install for, on a full disk say: that would leave the last worker in place.
  event.waitUntil(saved.keepOldScripts().catch(() => {}));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.delete(pagesCache));
  // Not waited for: a controlled page's requests would wait with it.
  saved.refresh().catch(() => {});
});

self.addEventListener("message", (event) => {
  const message = event.data as WorkerMessage;
  const run = {
    save: () => (message.type === "save" ? saved.keep(message.paths, message.daily) : Promise.resolve([])),
    "save-week": () => saved.keepWeek(),
    refresh: () => saved.refresh().then(() => []),
  }[message?.type];
  if (!run) return;
  event.waitUntil(
    run().then((kept) => event.ports[0]?.postMessage({ kept } satisfies WorkerReply)),
  );
});

serwist.addEventListeners();
