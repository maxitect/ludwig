import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { machineBusy } from "./helpers/load";

/**
 * T291's floor for the portrait Desk's scene on a throttled phone (`mobile-perf`: 390 x 844, CPU 4x, 150 ms and
 * 9 / 1.5 Mbps, as `scripts/dev/scene-load.mts --session`): time from navigation to the scene's first frame on a warm
 * visit, and the 95th percentile frame while it draws a pick-up, a browse, a put-down and a turn of the board. Each
 * limit is T291's measured value plus 15 %, so a change that slows the scene fails here. A hardware GPU only (ANGLE on
 * Metal on a Mac): software GL measures the machine. Local only, like every `@perf` spec.
 */
const GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
test.use({ launchOptions: { args: GPU } });

/** T291 at the top of its stack (PR D): this spec's own median first frame and frame p95 on the throttled phone, in ms. */
const MEASURED = { first: 969, p95: 16.8 };
const LIMIT = { first: MEASURED.first * 1.15, p95: MEASURED.p95 * 1.15 };

const board = (page: Page) => page.locator("main [data-board-scene]");

async function throttle(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (9_000_000 / 8) * 0.9, uploadThroughput: (1_500_000 / 8) * 0.9 });
  return cdp;
}

/** Milliseconds from navigation start to the board's first frame. */
const firstFrame = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const poll = () => {
          if (document.querySelector("[data-board-scene]")?.getAttribute("data-board-scene") === "webgl") resolve(performance.now());
          else requestAnimationFrame(poll);
        };
        poll();
      }),
  );

/** `requestAnimationFrame` deltas while `action` plays out over `ms`. */
async function frames(page: Page, action: () => Promise<unknown>, ms: number) {
  await page.evaluate(() => {
    const record = window as unknown as { __deltas: number[]; __on: boolean };
    record.__deltas = [];
    record.__on = true;
    let last = performance.now();
    const tick = (now: number) => {
      record.__deltas.push(now - last);
      last = now;
      if (record.__on) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await action();
  // Time is what is tested: the frames are being measured.
  await page.waitForTimeout(ms);
  return page.evaluate(() => {
    const record = window as unknown as { __deltas: number[]; __on: boolean };
    record.__on = false;
    return record.__deltas.slice(1);
  });
}

test.describe("the Desk's scene on a throttled phone", { tag: ["@visual", "@perf"] }, () => {
  test("reaches its first frame and keeps its frames within T291's numbers", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "CPU throttling is Chromium's");
    test.setTimeout(240_000);
    await page.goto("/");
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none";
    });
    test.skip(/swiftshader|llvmpipe|software|none/i.test(renderer), `needs a hardware GPU, got ${renderer}`);
    await signUp(page, uniqueEmail("scene-perf"));
    await expect(board(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
    await throttle(page);

    const firsts: number[] = [];
    for (let run = 0; run < 3; run++) {
      await page.goto("/puzzles", { waitUntil: "load" });
      // Time is what is tested: the frames are being measured.
      await page.waitForTimeout(1_000);
      await page.goto("/", { waitUntil: "commit" });
      firsts.push(await firstFrame(page));
    }
    await expect(board(page)).toHaveAttribute("data-anchors", /card0:/, { timeout: 30_000 });
    // Time is what is tested: the frames are being measured.
    await page.waitForTimeout(1_500);

    const deltas: number[] = [];
    deltas.push(...(await frames(page, () => board(page).locator("nav a").first().focus(), 900)));
    await expect(board(page)).toHaveAttribute("data-held", /./);
    for (let card = 0; card < 2; card++) deltas.push(...(await frames(page, () => page.keyboard.press("ArrowRight"), 700)));
    deltas.push(...(await frames(page, () => page.keyboard.press("Escape"), 900)));
    await page.locator("body").focus();
    const radios = page.getByRole("radiogroup", { name: "Groups on the board" }).getByRole("radio");
    deltas.push(...(await frames(page, () => radios.nth(1).click(), 1_200)));

    const first = [...firsts].sort((a, b) => a - b)[1];
    const sorted = [...deltas].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    console.log(`${renderer}: first frame ${firsts.map(Math.round).join(", ")} ms (median ${Math.round(first)}, limit ${Math.round(LIMIT.first)}); frame p95 ${p95.toFixed(1)} ms over ${deltas.length} (limit ${LIMIT.p95.toFixed(1)})`);
    test.skip(machineBusy(), "the machine is busy: the numbers would measure the load, not the scene");
    expect(first).toBeLessThanOrEqual(LIMIT.first);
    expect(p95).toBeLessThanOrEqual(LIMIT.p95);
  });
});
