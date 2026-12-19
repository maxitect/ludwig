import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { type Browser, type BrowserContext, chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import { NOTICE_VERSION } from "../../src/config/analytics";

/**
 * T284: how the Desk's and the Casebook's 3D scenes load, and what is on screen until they do.
 * `pnpm build && VERCEL_ENV=preview pnpm start --port 3284`, then `pnpm tsx scripts/dev/scene-load.mts [--label before]`.
 * Flags: `--base <origin>` (default http://localhost:3284), `--share <token>` (a Vercel share link's `_vercel_share`),
 * `--runs <n>` timed runs per case (default 3, median printed), `--only <case,…>` and `--no-film`. Against a preview, also
 * set `VERCEL_AUTOMATION_BYPASS_SECRET` (`vercel env pull`; never commit it).
 *
 * Signs up one `@e2e.test` account (seeded with solves on a local database), then for each case loads the page in a fresh
 * context (cold) and again in the same one (warm), on the desktop (1280 x 800) and on a throttled phone (390 x 844, CPU
 * 4x, 150 ms RTT, 9 / 1.5 Mbps), on a hardware GPU (ANGLE on Metal). Client navigations start on `/puzzles` and follow
 * a header link. A probe in the page notes, every frame, whether the 2D fallback (the hero's link lists, the shelves, the
 * plain Casebook) is on screen, whether the hero is holding, and when the scene draws (`data-desk-scene` /
 * `data-board-scene` = `webgl`, `data-book-painted`). One more run per case records a CDP screencast, sampled every 100 ms
 * from navigation start into `.verification/T284/film/<label>/<case>/` with a contact sheet.
 */
const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : fallback;
};
const base = flag("--base", "http://localhost:3284");
const share = flag("--share", "");
const label = flag("--label", "run");
const runs = Number(flag("--runs", "3"));
const only = flag("--only", "").split(",").filter(Boolean);
const film = !args.includes("--no-film");
const local = ["localhost", "127.0.0.1"].includes(new URL(base).hostname);
const out = path.join(process.cwd(), ".verification", flag("--out", "T284"));
process.loadEnvFile(".env.local");

const GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const THREE_MARKER = "THREE.";

type Device = "desktop" | "phone" | "phone6x";
const PHONE_CPU: Record<Device, number> = { desktop: 1, phone: 4, phone6x: 6 };
type Case = { name: string; device: Device; path: string; from?: string; cache: "cold" | "warm" };

const CASES: Case[] = (["desktop", "phone"] as const).flatMap((device) => [
  { name: `desk-cold-${device}`, device, path: "/", cache: "cold" as const },
  { name: `desk-warm-${device}`, device, path: "/", cache: "warm" as const },
  { name: `casebook-cold-${device}`, device, path: "/casebook", cache: "cold" as const },
  { name: `casebook-warm-${device}`, device, path: "/casebook", cache: "warm" as const },
  { name: `nav-desk-${device}`, device, path: "/", from: "/puzzles", cache: "cold" as const },
  { name: `nav-casebook-${device}`, device, path: "/casebook", from: "/puzzles", cache: "cold" as const },
]);

/** Runs in the page from the first script: notes each change of what the hero area shows, every frame. */
function probe() {
  type Mark = { t: number; fallback: boolean; holding: boolean; scene: boolean; painted: boolean };
  const store = window as unknown as { __t284: { marks: Mark[]; fcp: number | null; from: number } };
  store.__t284 = { marks: [], fcp: null, from: 0 };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (entry.name === "first-contentful-paint") store.__t284.fcp = entry.startTime;
  }).observe({ type: "paint", buffered: true });
  const onScreen = (node: Element) => {
    if (!node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
  };
  const read = () => {
    const hero = [...document.querySelectorAll("[data-desk-scene], [data-board-scene]")].find(
      (node) => node.getClientRects().length > 0,
    );
    const scene = hero ? (hero.getAttribute("data-desk-scene") ?? hero.getAttribute("data-board-scene")) === "webgl" : false;
    const fallback = [
      ...document.querySelectorAll(
        "[data-desk-scene] nav.paper-sheet, [data-board-scene] nav.paper-sheet, main section[aria-labelledby]:not([aria-labelledby$=hero-title]), [data-section]",
      ),
    ].some((node) => !node.closest("[data-book-region]") && onScreen(node));
    const holding = Boolean(hero) && !scene && !fallback;
    const painted = document.querySelector("[data-book-region]")?.getAttribute("data-book-painted") === "true";
    return { fallback, holding, scene, painted };
  };
  let last = "";
  const tick = () => {
    const state = read();
    const key = JSON.stringify(state);
    if (key !== last) {
      last = key;
      store.__t284.marks.push({ t: performance.now(), ...state });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** A preview's API sign-up meets Vercel's security checkpoint without the project's automation bypass (env only). */
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
const bypassHeaders: Record<string, string> = bypass ? { "x-vercel-protection-bypass": bypass, "x-vercel-set-bypass-cookie": "true", "x-vercel-skip-toolbar": "1" } : {};

const consent = (origin: string) => ({
  name: "ludwig_consent",
  value: `rejected.${NOTICE_VERSION}`,
  domain: new URL(origin).hostname,
  path: "/",
  expires: Math.floor(Date.now() / 1000) + 365 * 86_400,
  httpOnly: false,
  secure: new URL(origin).protocol === "https:",
  sameSite: "Lax" as const,
});

async function account(browser: Browser) {
  const email = `t284-${Date.now().toString(36)}@e2e.test`;
  const password = "correct-horse-battery";
  const context = await browser.newContext({ extraHTTPHeaders: bypassHeaders });
  if (share) await context.request.get(`${base}/?_vercel_share=${share}`);
  const headers = { origin: base, "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 254) + 1}` };
  const up = await context.request.post(`${base}/api/auth/sign-up/email`, { data: { email, password, name: "Ada Lovelace" }, headers });
  if (!up.ok()) throw new Error(`sign-up answered ${up.status()}: ${await up.text()}`);
  const signIn = await context.request.post(`${base}/api/auth/sign-in/email`, { data: { email, password }, headers });
  if (!signIn.ok()) throw new Error(`sign-in answered ${signIn.status()}: ${await signIn.text()}`);
  if (local) {
    const { seedCasebook } = await import("../../e2e/helpers/casebook");
    await seedCasebook(email);
    const { seedAttemptsFor } = await import("../../e2e/helpers/db");
    const started = [1, 2, 3, 4].map((startedDaysAgo) => ({ startedDaysAgo }));
    await seedAttemptsFor(email, "word-search", started);
    await seedAttemptsFor(email, "odd-one-out", started);
  }
  await context.addCookies([consent(base)]);
  const state = await context.storageState();
  await context.close();
  return state;
}

async function open(browser: Browser, state: Awaited<ReturnType<typeof account>>, device: Device) {
  const context = await browser.newContext({
    storageState: state,
    serviceWorkers: "allow",
    viewport: device === "desktop" ? { width: 1280, height: 800 } : { width: 390, height: 844 },
    isMobile: device !== "desktop",
    hasTouch: device !== "desktop",
    extraHTTPHeaders: bypassHeaders,
  });
  /** tsx keeps function names with an `__name` helper, which the page does not have. */
  await context.addInitScript({ content: "globalThis.__name = (fn) => fn;" });
  await context.addInitScript(probe);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  if (device !== "desktop") {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: PHONE_CPU[device] });
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (9_000_000 / 8) * 0.9,
      uploadThroughput: (1_500_000 / 8) * 0.9,
    });
  }
  return { context, page, cdp };
}

const url = (route: string) => `${base}${route}${share ? `${route.includes("?") ? "&" : "?"}_vercel_share=${share}` : ""}`;

const threeChunks = new Set<string>();

function noteThree(page: Page) {
  page.on("response", async (response) => {
    const at = response.url();
    if (!at.endsWith(".js") || threeChunks.has(at)) return;
    const body = await response.text().catch(() => "");
    if (body.includes(THREE_MARKER)) threeChunks.add(at);
  });
}

type Frame = { t: number; data: Buffer };

async function screencast(page: Page, cdp: Awaited<ReturnType<BrowserContext["newCDPSession"]>>) {
  const frames: { epoch: number; data: Buffer }[] = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ epoch: (metadata.timestamp ?? Date.now() / 1000) * 1000, data: Buffer.from(data, "base64") });
    void cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 60, maxWidth: 640, maxHeight: 640, everyNthFrame: 1 });
  return async (origin: number): Promise<Frame[]> => {
    await cdp.send("Page.stopScreencast").catch(() => {});
    return frames.map(({ epoch, data }) => ({ t: epoch - origin, data }));
  };
}

type Reading = {
  fcp: number | null;
  /** When the 2D fallback was first on screen, and for how long in all, before the scene drew. */
  fallbackAt: number | null;
  fallbackMs: number;
  holdingAt: number | null;
  scene: number | null;
  painted: number | null;
  delay: number | null;
  chunk: number | null;
  textures: number | null;
  rest: number | null;
};

/** Waits for the scene (or 30 s, or 60 s throttled), then reads the probe and the resource timings. */
async function measure(page: Page, start: number, limit: number): Promise<Reading> {
  await page
    .waitForFunction(
      () => {
        const marks = (window as unknown as { __t284: { marks: { scene: boolean }[] } }).__t284?.marks ?? [];
        return marks.some((mark) => mark.scene);
      },
      undefined,
      { timeout: limit, polling: 200 },
    )
    .catch(() => {});
  await page.waitForTimeout(400);
  const chunks = [...threeChunks];
  return page.evaluate(
    ({ start, chunks }) => {
      type Mark = { t: number; fallback: boolean; holding: boolean; scene: boolean; painted: boolean };
      const { marks, fcp } = (window as unknown as { __t284: { marks: Mark[]; fcp: number | null } }).__t284;
      const after = marks.filter((mark) => mark.t >= start);
      const sceneMark = after.find((mark) => mark.scene);
      const end = sceneMark?.t ?? performance.now();
      let fallbackMs = 0;
      let since: number | null = null;
      const before = marks.filter((mark) => mark.t < start).at(-1);
      if (before?.fallback) since = start;
      for (const mark of after) {
        if (mark.t > end) break;
        if (mark.fallback && since === null) since = mark.t;
        if (!mark.fallback && since !== null) {
          fallbackMs += mark.t - since;
          since = null;
        }
      }
      if (since !== null) fallbackMs += end - since;
      const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const three = resources.filter((entry) => chunks.includes(entry.name) && entry.startTime >= start);
      const chunkStart = three.length ? Math.min(...three.map((entry) => entry.startTime)) : null;
      const chunkEnd = three.length ? Math.max(...three.map((entry) => entry.responseEnd)) : null;
      const textures = resources.filter((entry) => /\/textures\//.test(entry.name) && entry.startTime >= start);
      const texturesEnd = textures.length ? Math.max(...textures.map((entry) => entry.responseEnd)) : null;
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const ready = start > 0 ? start : (nav?.domContentLoadedEventEnd ?? 0);
      const at = (value: number | null | undefined) => (value == null ? null : Math.round(value - start));
      const fetched = Math.max(chunkEnd ?? 0, texturesEnd ?? 0);
      return {
        fcp: start > 0 ? null : fcp === null ? null : Math.round(fcp),
        fallbackAt: at(after.find((mark) => mark.fallback && mark.t <= end)?.t ?? (before?.fallback ? start : null)),
        fallbackMs: Math.round(fallbackMs),
        holdingAt: at(after.find((mark) => mark.holding)?.t),
        scene: at(sceneMark?.t),
        painted: at(after.find((mark) => mark.painted)?.t),
        delay: chunkStart === null ? null : Math.round(chunkStart - ready),
        chunk: chunkStart === null || chunkEnd === null ? null : Math.round(chunkEnd - chunkStart),
        textures: texturesEnd === null || chunkEnd === null ? null : Math.round(Math.max(0, texturesEnd - chunkEnd)),
        rest: sceneMark && fetched ? Math.round(sceneMark.t - fetched) : null,
      };
    },
    { start, chunks },
  );
}

/** One visit: navigation (or a click from `from`), timed from navigation start (or the click). */
async function visit(browser: Browser, state: Awaited<ReturnType<typeof account>>, item: Case, record: boolean) {
  const { context, page, cdp } = await open(browser, state, item.device);
  noteThree(page);
  const limit = item.device === "desktop" ? 30_000 : 60_000;
  try {
    if (item.cache === "warm") {
      await page.goto(url(item.path), { waitUntil: "domcontentloaded" });
      await measure(page, 0, limit);
      await page.goto(url("/puzzles"), { waitUntil: "load" });
      await page.waitForTimeout(1_000);
    }
    if (item.from) {
      await page.goto(url(item.from), { waitUntil: "load" });
      await page.waitForTimeout(1_000);
    }
    const stop = record ? await screencast(page, cdp) : null;
    let start = 0;
    if (item.from) {
      start = await page.evaluate((href) => {
        const link = document.querySelector<HTMLAnchorElement>(`header a[href="${href}"]`);
        if (!link) throw new Error(`no header link to ${href}`);
        const at = performance.now();
        link.click();
        return at;
      }, item.path);
    } else {
      await page.goto(url(item.path), { waitUntil: "commit" });
    }
    const reading = await measure(page, start, limit);
    let frames: Frame[] = [];
    if (stop) {
      const origin = await page.evaluate((s) => performance.timeOrigin + s, start);
      frames = await stop(origin);
    }
    return { reading, frames };
  } finally {
    await context.close();
  }
}

const median = (values: (number | null)[]) => {
  const known = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
  return known.length ? known[Math.floor((known.length - 1) / 2)] : null;
};

async function writeFilm(item: Case, frames: Frame[], reading: Reading) {
  const dir = path.join(out, "film", label, item.name);
  mkdirSync(dir, { recursive: true });
  const end = Math.min((reading.scene ?? 8_000) + 600, 20_000);
  const tiles: { input: Buffer; left: number; top: number }[] = [];
  const width = 200;
  let height = 0;
  const columns = 10;
  for (let t = 0; t <= end; t += 100) {
    const frame = frames.filter((candidate) => candidate.t <= t).at(-1);
    if (!frame) continue;
    const file = path.join(dir, `t${String(t).padStart(5, "0")}.jpg`);
    writeFileSync(file, frame.data);
    const resized = await sharp(frame.data).resize({ width }).toBuffer({ resolveWithObject: true });
    height = Math.max(height, resized.info.height);
    const caption = Buffer.from(
      `<svg width="70" height="18"><rect width="70" height="18" fill="black"/><text x="4" y="13" font-size="12" font-family="sans-serif" fill="yellow">${t} ms</text></svg>`,
    );
    const tile = await sharp(resized.data).composite([{ input: caption, top: resized.info.height - 18, left: 0 }]).toBuffer();
    tiles.push({ input: tile, left: (tiles.length % columns) * width, top: 0 });
  }
  const rows = Math.ceil(tiles.length / columns);
  const sheet = sharp({
    create: { width: columns * width, height: rows * height, channels: 3, background: { r: 128, g: 128, b: 128 } },
  }).composite(tiles.map((tile, at) => ({ ...tile, top: Math.floor(at / columns) * height })));
  await sheet.jpeg({ quality: 70 }).toFile(path.join(out, "film", label, `${item.name}.jpg`));
}

if (args.includes("--session")) {
  const { runSession } = await import("./scene-session.mjs");
  await runSession({ base, label, runs, only, out, trace: args.includes("--trace"), shots: args.includes("--shots"), account, open, url, noteJs: noteThree, measure });
  process.exit(0);
}

const browser = await chromium.launch({ args: GPU });
const state = await account(browser);
const table: Record<string, Record<keyof Reading, number | null>> = {};
for (const item of CASES.filter(({ name }) => !only.length || only.includes(name))) {
  const readings: Reading[] = [];
  for (let run = 0; run < runs; run += 1) readings.push((await visit(browser, state, item, false)).reading);
  if (film) {
    const { reading, frames } = await visit(browser, state, item, true);
    await writeFilm(item, frames, reading);
  }
  const keys = Object.keys(readings[0]) as (keyof Reading)[];
  table[item.name] = Object.fromEntries(keys.map((key) => [key, median(readings.map((reading) => reading[key]))])) as Record<
    keyof Reading,
    number | null
  >;
  console.log(item.name, JSON.stringify(table[item.name]), `runs: ${readings.map((reading) => reading.scene).join(", ")}`);
}
await browser.close();
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `scene-load-${label}.json`), JSON.stringify(table, null, 2));
const columns = ["fcp", "fallbackAt", "fallbackMs", "holdingAt", "scene", "painted", "delay", "chunk", "textures", "rest"] as const;
console.log(`\n| case | ${columns.join(" | ")} |\n|${" --- |".repeat(columns.length + 1)}`);
for (const [name, row] of Object.entries(table)) console.log(`| ${name} | ${columns.map((key) => row[key] ?? "–").join(" | ")} |`);
