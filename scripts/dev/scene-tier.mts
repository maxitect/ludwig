import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
import { NOTICE_VERSION } from "../../src/config/analytics";
import { gpuProbe, weakBySignals } from "../../src/utils/device-tier";

/**
 * T290: what the 3D scene costs on devices of different strength, to set the bar `src/utils/device-tier.ts` uses.
 * `pnpm build && VERCEL_ENV=preview pnpm start --port 3290`, then `pnpm tsx scripts/dev/scene-tier.mts [--label run]`.
 * Flags: `--base <origin>` (default http://localhost:3290), `--runs <n>` (default 3, medians printed),
 * `--only <profile,…>`. Local database only (seeds seven puzzles in progress).
 *
 * Each profile loads `/` signed in, with the verdict forced to "capable" so the scene is always tried, and reports the
 * signals the check reads (renderer, texture limit, cores, memory, pixels), the time from navigation start to the
 * scene's first frame, and the frame times (page `requestAnimationFrame` deltas) through a pick-up and a put-down on the
 * desk, or a board turn each way on the easel. Hardware profiles draw on the Mac's GPU (ANGLE on Metal); software ones
 * on SwiftShader, which stands in for a phone with no usable GPU. Cores and memory are emulated.
 */
const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : fallback;
};
const base = flag("--base", "http://localhost:3290");
const label = flag("--label", "run");
const runs = Number(flag("--runs", "3"));
const only = flag("--only", "").split(",").filter(Boolean);
const out = path.join(process.cwd(), ".verification", "T290");
process.loadEnvFile(".env.local");

const HARDWARE = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const SOFTWARE = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];

type Profile = {
  name: string;
  gpu: "hardware" | "software";
  viewport: { width: number; height: number };
  phone: boolean;
  dpr: number;
  cpu: number;
  cores: number | null;
  memory: number | null;
};

const PROFILES: Profile[] = [
  { name: "desktop", gpu: "hardware", viewport: { width: 1280, height: 800 }, phone: false, dpr: 2, cpu: 1, cores: null, memory: null },
  { name: "phone-4x", gpu: "hardware", viewport: { width: 390, height: 844 }, phone: true, dpr: 3, cpu: 4, cores: null, memory: null },
  { name: "phone-6x", gpu: "hardware", viewport: { width: 390, height: 844 }, phone: true, dpr: 3, cpu: 6, cores: 4, memory: 4 },
  { name: "lowend-4x-sw", gpu: "software", viewport: { width: 360, height: 780 }, phone: true, dpr: 2, cpu: 4, cores: 4, memory: 2 },
  { name: "lowend-6x-sw", gpu: "software", viewport: { width: 360, height: 780 }, phone: true, dpr: 2, cpu: 6, cores: 4, memory: 2 },
  { name: "desktop-sw", gpu: "software", viewport: { width: 1280, height: 800 }, phone: false, dpr: 1, cpu: 1, cores: null, memory: null },
];

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : NaN;
};

/** Runs in the page: what the check would read. */
function signals() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2");
  const caveat = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }) === null;
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    renderer: gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : null,
    maxTexture: gl ? Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) : null,
    caveat,
    cores: navigator.hardwareConcurrency,
    memory: nav.deviceMemory ?? null,
    pixels: Math.round(screen.width * screen.height * devicePixelRatio ** 2),
    dpr: devicePixelRatio,
  };
}

/** Starts a sampler of `requestAnimationFrame` deltas; `stopFrames` returns them. */
function startFrames() {
  const kept = window as unknown as { __deltas: number[]; __on: boolean };
  kept.__deltas = [];
  kept.__on = true;
  let last = performance.now();
  const tick = (now: number) => {
    kept.__deltas.push(now - last);
    last = now;
    if (kept.__on) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const stopFrames = (page: Page) =>
  page.evaluate(() => {
    const kept = window as unknown as { __deltas: number[]; __on: boolean };
    kept.__on = false;
    return kept.__deltas;
  });

async function account(browser: Browser) {
  const email = `t290-${Date.now().toString(36)}@e2e.test`;
  const password = "correct-horse-battery";
  const context = await browser.newContext();
  const headers = { origin: base, "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 254) + 1}` };
  const up = await context.request.post(`${base}/api/auth/sign-up/email`, { data: { email, password, name: "Ada Lovelace" }, headers });
  if (!up.ok()) throw new Error(`sign-up answered ${up.status()}`);
  const signIn = await context.request.post(`${base}/api/auth/sign-in/email`, { data: { email, password }, headers });
  if (!signIn.ok()) throw new Error(`sign-in answered ${signIn.status()}`);
  const { seedAttemptsFor, saveSudokuAttemptsFor } = await import("../../e2e/helpers/db");
  await seedAttemptsFor(email, "sudoku", Array.from({ length: 7 }, () => ({ startedDaysAgo: 1 })));
  await saveSudokuAttemptsFor(email);
  const cookies = await context.cookies();
  await context.close();
  return cookies;
}

type Run = { signals: ReturnType<typeof signals>; first: number | null; deltas: number[]; probe: number[]; weakBySignals: boolean };

async function visit(browser: Browser, cookies: Awaited<ReturnType<typeof account>>, profile: Profile): Promise<Run> {
  const context = await browser.newContext({
    viewport: profile.viewport,
    deviceScaleFactor: profile.dpr,
    isMobile: profile.phone,
    hasTouch: profile.phone,
  });
  const host = new URL(base).hostname;
  await context.addCookies([
    ...cookies,
    { name: "ludwig_consent", value: `rejected.${NOTICE_VERSION}`, domain: host, path: "/" },
    { name: "device-tier", value: "capable", domain: host, path: "/" },
  ]);
  await context.addInitScript("window.__name = (fn) => fn");
  if (profile.memory !== null) {
    await context.addInitScript((memory) => Object.defineProperty(navigator, "deviceMemory", { get: () => memory }), profile.memory);
  }
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
  if (profile.cores !== null) await cdp.send("Emulation.setHardwareConcurrencyOverride", { hardwareConcurrency: profile.cores });
  try {
    await page.goto(`${base}/`, { waitUntil: "commit" });
    const drawn = await page
      .evaluate(
        () =>
          new Promise<number | null>((resolve) => {
            const limit = performance.now() + 90_000;
            function poll() {
              const hero = [...document.querySelectorAll("[data-desk-scene], [data-board-scene]")].find((node) => node.getClientRects().length > 0);
              const value = hero?.getAttribute("data-desk-scene") ?? hero?.getAttribute("data-board-scene");
              if (value === "webgl") resolve(performance.now());
              else if (performance.now() > limit) resolve(null);
              else setTimeout(poll, 20);
            }
            poll();
          }),
      )
      .catch((error) => {
        console.error(String(error).slice(0, 200));
        return null;
      });
    const first = drawn;
    const seen = await page.evaluate(signals);
    const deltas: number[] = [];
    if (first !== null) {
      await page.waitForTimeout(1_500);
      const turn = async (action: () => Promise<unknown>) => {
        await page.evaluate(startFrames);
        await action();
        await page.waitForTimeout(1_500);
        deltas.push(...(await stopFrames(page)));
      };
      if (profile.viewport.height > profile.viewport.width) {
        await turn(() => page.getByRole("button", { name: "Next board", exact: true }).click());
        await turn(() => page.getByRole("button", { name: "Previous board", exact: true }).click());
      } else {
        await turn(() => page.locator("[data-desk-scene] nav a").first().focus());
        await turn(() => page.keyboard.press("ArrowRight"));
        await turn(() => page.keyboard.press("Escape"));
      }
    }
    const probe: number[] = [];
    for (let at = 0; at < 3; at += 1) probe.push((await page.evaluate(`(${gpuProbe.toString()})(60)`)) as number);
    const weak = (await page.evaluate(`(${weakBySignals.toString()})()`)) as boolean;
    return { signals: seen, first: first === null ? null : Math.round(first), deltas, probe, weakBySignals: weak };
  } finally {
    await context.close();
  }
}

const hardware = await chromium.launch({ args: HARDWARE });
const software = await chromium.launch({ args: SOFTWARE });
const cookies = await account(hardware);
const table: Record<string, unknown> = {};
for (const profile of PROFILES.filter(({ name }) => !only.length || only.includes(name))) {
  const browser: Browser = profile.gpu === "hardware" ? hardware : software;
  const results: Run[] = [];
  for (let run = 0; run < runs; run += 1) results.push(await visit(browser, cookies, profile));
  const firsts = results.map((result) => result.first).filter((value): value is number => value !== null);
  const deltas = results.flatMap((result) => result.deltas).sort((a, b) => a - b);
  const row = {
    ...results[0].signals,
    first: firsts.length === results.length ? median(firsts) : null,
    drew: `${firsts.length}/${results.length}`,
    frames: deltas.length,
    p50: Math.round(median(deltas) * 10) / 10,
    p95: Math.round((deltas[Math.floor(deltas.length * 0.95)] ?? NaN) * 10) / 10,
    over50: deltas.filter((delta) => delta > 50).length,
    over100: deltas.filter((delta) => delta > 100).length,
    probeMs: Math.round(median(results.flatMap((result) => result.probe)) * 100) / 100,
    weakBySignals: results[0].weakBySignals,
  };
  table[profile.name] = row;
  console.log(profile.name, JSON.stringify(row));
}
await hardware.close();
await software.close();
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `scene-tier-${label}.json`), JSON.stringify(table, null, 2));
