import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { seedCasebook } from "./helpers/casebook";

/**
 * Picking up the Casebook (T250): the book on the Desk, or beside the easel's plan chest, lifts, comes to the camera
 * and opens as the URL becomes `/casebook`, in the stage's one canvas, and closes and is set down as the URL returns.
 * These wait for the scene to draw, so they are `@visual`: local only, never in CI (T222).
 */

const region = (page: Page) => page.locator("main [data-book-region]");
const sceneOf = (page: Page, isMobile: boolean) => page.locator(isMobile ? "main [data-board-scene]" : "main [data-desk-scene]");

async function signedInWithSolves(page: Page) {
  const email = uniqueEmail("pick-up");
  await signUp(page, email, "Ada Lovelace");
  await seedCasebook(email);
}

/** The Desk at rest with its book shown and the first spread painted, so a press picks the book up; 1440 x 900 on the desk. */
async function deskReady(page: Page, isMobile: boolean) {
  if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const scene = sceneOf(page, isMobile);
  await expect(scene).toHaveAttribute(isMobile ? "data-board-scene" : "data-desk-scene", "webgl", { timeout: 90_000 });
  await expect(scene).toHaveAttribute("data-anchors", /(?:^| )casebook:/, { timeout: 30_000 });
  await expect(region(page)).toHaveAttribute("data-book-lift", "rest");
  await expect(region(page)).toHaveAttribute("data-book-painted", "true", { timeout: 30_000 });
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("[data-desk-scene] canvas, [data-board-scene] canvas")!;
    canvas.dataset.stageId = "kept";
  });
}

const sameCanvas = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLCanvasElement>("[data-desk-scene] canvas, [data-board-scene] canvas")?.dataset.stageId);

/** Where the book is on screen, from the hero's anchors, in page pixels. */
async function bookPoint(page: Page, isMobile: boolean) {
  const scene = sceneOf(page, isMobile);
  const anchors = (await scene.getAttribute("data-anchors"))!;
  const [, ax, ay] = /(?:^| )casebook:([\d.]+),([\d.]+)/.exec(anchors)!;
  const rect = (await scene.boundingBox())!;
  return { x: rect.x + Number(ax) * rect.width, y: rect.y + Number(ay) * rect.height };
}

test.describe("picking up the Casebook", { tag: "@visual" }, () => {
  test.slow();

  test("a press on the book or Enter on its link opens /casebook in the same canvas, and back puts it down, even mid-motion", async ({ page, isMobile }) => {
    await signedInWithSolves(page);
    await deskReady(page, isMobile);
    const at = await bookPoint(page, isMobile);
    if (isMobile) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.click(at.x, at.y);
    await expect(page).toHaveURL((url) => url.pathname === "/casebook" && url.hash === "#contents");
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 30_000 });

    await page.getByRole("button", { name: "Put down" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(region(page)).toHaveAttribute("data-book-lift", "rest", { timeout: 10_000 });

    const link = sceneOf(page, isMobile).getByRole("link", { name: "The Casebook" });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(region(page)).toHaveAttribute("data-book-lift", "opening", { timeout: 30_000 });
    /** Back while it opens turns it round from where it is. */
    await page.goBack();
    await expect(region(page)).toHaveAttribute("data-book-lift", "rest", { timeout: 10_000 });
    expect(new URL(page.url()).pathname).toBe("/");
    expect(await sameCanvas(page)).toBe("kept");
  });
});

test.describe("the Casebook's pick-up", { tag: ["@visual", "@perf"] }, () => {
  test("frame times of the pick-up on the throttled phone, the route's commit included", async ({ page, browserName, isMobile }, info) => {
    test.skip(browserName !== "chromium" || !isMobile, "the mobile-perf project measures this");
    test.setTimeout(300_000);
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const debug = gl?.getExtension("WEBGL_debug_renderer_info");
      return gl && debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : "none";
    });
    test.skip(/swiftshader|llvmpipe|software|none/i.test(renderer), `needs a hardware GPU, got ${renderer}`);
    await signedInWithSolves(page);
    const cdp = await page.context().newCDPSession(page);
    const runs: number[][] = [];
    for (let repeat = 0; repeat < 3; repeat++) {
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await deskReady(page, true);
      // Time is what is tested: the frames are being measured.
      await page.waitForTimeout(1000);
      const at = await bookPoint(page, true);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      /**
       * The page samples its frames and notes the motion itself, and the test waits on one promise: a polling `expect`
       * builds an aria snapshot each try, 25 to 40 ms of the main thread at 4x, which measured the harness, not the
       * pick-up (T250 review).
       */
      const done = page.evaluate(
        () =>
          new Promise<{ frames: number[]; opening: boolean }>((resolve) => {
            const node = document.querySelector("[data-book-region]")!;
            const frames: number[] = [];
            let opening = false;
            let sampling = true;
            let last = performance.now();
            const tick = (now: number) => {
              frames.push(now - last);
              last = now;
              if (sampling) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
            const observer = new MutationObserver(() => {
              if (node.getAttribute("data-book-lift") === "opening") opening = true;
              if (node.getAttribute("data-book-held") !== "true") return;
              sampling = false;
              observer.disconnect();
              resolve({ frames: frames.slice(1), opening });
            });
            observer.observe(node, { attributes: true });
          }),
      );
      // Time is what is tested: the frames are being measured.
      await page.waitForTimeout(100);
      await page.touchscreen.tap(at.x, at.y);
      const { frames, opening } = await done;
      expect(opening, "the book was picked up, not cut to open").toBe(true);
      runs.push(frames);
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
    const deltas = runs.flat();
    const line = `${renderer}\npick-up, 4x CPU, 3 runs, ${deltas.length} frames: median ${median(deltas).toFixed(1)} ms, worst ${Math.max(...deltas).toFixed(1)} ms\n${runs
      .map((run, i) => `run ${i + 1}: ${run.length} frames, median ${median(run).toFixed(1)}, worst ${Math.max(...run).toFixed(1)} at ${run.indexOf(Math.max(...run))}`)
      .join("\n")}`;
    console.log(line);
    await info.attach("frame-times", { body: line, contentType: "text/plain" });
    expect(median(deltas)).toBeLessThanOrEqual(16.7);
    expect(Math.max(...deltas)).toBeLessThanOrEqual(50);
  });
});
