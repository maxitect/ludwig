import type { CDPSession } from "@playwright/test";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { signUp, uniqueEmail } from "./helpers/auth";
import { seedCasebook } from "./helpers/casebook";
import { machineBusy } from "./helpers/load";

/**
 * Picking up the Casebook (T250): the book on the Desk, or beside the easel's plan chest, lifts, comes to the camera
 * and opens as the URL becomes `/casebook`, in the stage's one canvas, and closes and is set down as the URL returns.
 * The frames are the screen's own (CDP's screencast, every composited frame, the DOM pages included), so a pop at the
 * route's commit or where the DOM pages take over from the textures shows as a step larger than the motion's own.
 * These wait for the scene to draw, so they are `@visual`: local only, never in CI (T222).
 */

/** A hardware GPU (ANGLE on Metal), as T247's and T249's checks: software GL measures the machine, not the scene. */
const GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
test.use({ launchOptions: { args: GPU } });

const region = (page: Page) => page.locator("[data-book-region]");
const sceneOf = (page: Page, isMobile: boolean) => page.locator(isMobile ? "[data-board-scene]" : "[data-desk-scene]");

/**
 * The largest change the DOM's takeover may make. Under 1 on the phone; 1.3 on the desk, by the user's decision
 * (T250): there the print (words painted in canvas) and the DOM (the browser's own text) differ only in the
 * antialiasing at each glyph's edge, about 1.2 over the spread's two pages of type, with no offset between them.
 */
const takeoverLimit = (isMobile: boolean) => (isMobile ? 1 : 1.3);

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

async function headerCasebook(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Casebook" }).click();
  } else {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Casebook" }).click();
  }
}

/**
 * Notes when the book's motion starts and ends, when the DOM pages are placed on the spread, and the page's scroll at
 * the motion's start, in the screencast's clock (seconds since the epoch).
 */
async function watch(page: Page) {
  await page.evaluate(() => {
    const store = window as unknown as { __marks: Record<string, number> };
    store.__marks = {};
    const node = document.querySelector("[data-book-region]")!;
    const mark = (key: string, value = Date.now() / 1000) => {
      if (!(key in store.__marks)) store.__marks[key] = value;
    };
    new MutationObserver(() => {
      const lift = node.getAttribute("data-book-lift");
      if (lift === "opening" || lift === "closing") {
        mark(`${lift}:start`);
        mark(`${lift}:scrollY`, window.scrollY);
      }
      if (lift === "open") mark("open");
      if (lift === "rest" && "closing:start" in store.__marks) mark("rest");
      if (node.getAttribute("data-book-held") === "true") mark("held");
    }).observe(node, { attributes: true });
  });
}

const marks = (page: Page) => page.evaluate(() => (window as unknown as { __marks: Record<string, number> }).__marks);

type Frame = { at: number; data: Buffer };

/** Records every frame the compositor produces until `stop` is called. */
async function screencast(page: Page) {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const frames: Frame[] = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ at: metadata.timestamp ?? Date.now() / 1000, data: Buffer.from(data, "base64") });
    void cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  return async () => {
    await cdp.send("Page.stopScreencast");
    await cdp.detach();
    return frames;
  };
}

/** A box on screen as shares of the viewport's width and height. */
type Box = { left: number; top: number; width: number; height: number };

/**
 * The mean absolute difference of two frames per channel, 0 to 255: of the whole frame at 480 px wide (the motion's
 * steps), or of one box in it at full resolution (the takeover, where the difference is a pixel's worth of type).
 */
async function difference(a: Buffer, b: Buffer, box?: Box) {
  const raw = async (input: Buffer) => {
    const image = sharp(input).removeAlpha();
    if (!box) return image.resize({ width: 480 }).raw().toBuffer();
    const { width = 0, height = 0 } = await sharp(input).metadata();
    const region = { left: Math.round(box.left * width), top: Math.round(box.top * height), width: Math.round(box.width * width), height: Math.round(box.height * height) };
    return image.extract(region).raw().toBuffer();
  };
  const [x, y] = await Promise.all([raw(a), raw(b)]);
  if (x.length !== y.length) return 255;
  let sum = 0;
  for (let i = 0; i < x.length; i++) sum += Math.abs(x[i] - y[i]);
  return sum / x.length;
}

/**
 * The open book's buttons, and the frame above them, as shares of the viewport. Put down, Plain view, Previous and Next appear in
 * the commit that places the DOM pages, so the first frame they show in is the takeover's, and the takeover is
 * measured over everything above them, the whole spread included.
 */
const controlBoxes = (page: Page) =>
  page.evaluate(() => {
    const rects = [...document.querySelectorAll("[data-book-region] button")]
      .filter((node) => /^(Put down|Plain view|Previous|Next)$/.test(node.textContent?.trim() ?? ""))
      .map((node) => node.getBoundingClientRect());
    const top = Math.min(innerHeight, ...rects.map((r) => r.top));
    return {
      above: { left: 0, top: 0, width: 1, height: top / innerHeight },
      controls: { left: 0, top: top / innerHeight, width: 1, height: (innerHeight - top) / innerHeight },
    };
  });

/**
 * The steps between consecutive frames from the last frame before the motion to a second after the DOM pages are
 * placed (or the book is set down). Inside the motion each step is the motion's own; the step into it (the press, the
 * route's commit) and every step after it (the DOM pages taking over, the heading, the controls) must be no larger than
 * the motion's largest. Over the DOM's takeover (the frame the buttons first show in and the next) the frame above the
 * buttons must change by under 1 at each step.
 */
async function steps(frames: Frame[], start: number, end: number, boxes?: Awaited<ReturnType<typeof controlBoxes>>) {
  const first = Math.max(0, frames.findIndex((frame) => frame.at >= start) - 1);
  const last = frames.findIndex((frame) => frame.at > end + 1);
  const span = frames.slice(first, last < 0 ? undefined : last);
  const out: { at: number; diff: number; inside: boolean }[] = [];
  for (let i = 1; i < span.length; i++) {
    out.push({ at: span[i].at - start, diff: await difference(span[i - 1].data, span[i].data), inside: span[i - 1].at >= start && span[i].at <= end });
  }
  const motion = Math.max(...out.filter((step) => step.inside).map((step) => step.diff));
  const edges = out.filter((step) => !step.inside);
  let takeover: { at: number; steps: number[] } | undefined;
  if (boxes) {
    for (let i = 1; i < span.length && !takeover; i++) {
      if (span[i].at < end || (await difference(span[i - 1].data, span[i].data, boxes.controls)) < 0.5) continue;
      const over = [];
      for (let k = i; k < Math.min(span.length, i + 2); k++) over.push(await difference(span[k - 1].data, span[k].data, boxes.above));
      takeover = { at: span[i].at - start, steps: over };
    }
  }
  return { span, out, motion, edges, takeover };
}

/** Frame diffs only mean something on a machine nothing else is using: skip the limits, keep the measurement. */
const skipWhenBusy = () => test.skip(machineBusy(), "the machine is busy: the frame steps would measure the load, not the motion");

function log(info: { attach: (name: string, options: { body: string; contentType: string }) => Promise<void> }, name: string, result: Awaited<ReturnType<typeof steps>>) {
  const body = `${name}: ${result.span.length} frames, motion's largest step ${result.motion.toFixed(2)}, edges ${result.edges.map((step) => `${step.at.toFixed(3)}s:${step.diff.toFixed(2)}`).join(" ")}${result.takeover === undefined ? "" : `, at the DOM's takeover (${result.takeover.at.toFixed(3)} s) ${result.takeover.steps.map((step) => step.toFixed(2)).join(" then ")}`}\n${result.out.map((step) => `${step.at.toFixed(3)} ${step.diff.toFixed(2)}${step.inside ? "" : " edge"}`).join("\n")}`;
  console.log(body.split("\n")[0]);
  return info.attach(name, { body, contentType: "text/plain" });
}

async function save(frames: Frame[], dir: string, from: number) {
  const fs = await import("node:fs/promises");
  await fs.mkdir(dir, { recursive: true });
  await Promise.all(frames.map((frame, i) => fs.writeFile(`${dir}/${String(i).padStart(3, "0")}-${(frame.at - from).toFixed(3)}.png`, frame.data)));
}

test.describe("picking up the Casebook", { tag: "@visual" }, () => {
  /** Waits on a WebGL scene's first frame, which other jobs on the machine can delay past any budget: one retry, local only (@visual never runs in CI, T280). */
  test.describe.configure({ retries: 1 });
  test.slow();

  test("a press on the book lifts, opens and ends on /casebook in one motion, in the same canvas", async ({ page, isMobile }, info) => {
    test.setTimeout(300_000);
    await signedInWithSolves(page);
    await deskReady(page, isMobile);
    await watch(page);
    const stop = await screencast(page);
    await page.waitForTimeout(300);
    const at = await bookPoint(page, isMobile);
    if (isMobile) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.click(at.x, at.y);
    await expect(page).toHaveURL((url) => url.pathname === "/casebook" && url.hash === "#contents", { timeout: 30_000 });
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 30_000 });
    await expect(region(page)).toHaveAttribute("data-book-lift", "open");
    await page.waitForTimeout(1200);
    const frames = await stop();
    expect(await sameCanvas(page)).toBe("kept");
    const m = await marks(page);
    const result = await steps(frames, m["opening:start"], m.open, await controlBoxes(page));
    await log(info, "pick-up", result);
    skipWhenBusy();
    await save(result.span, info.outputPath("frames"), m["opening:start"]);
    expect(m.held).toBeGreaterThanOrEqual(m.open);
    for (const step of result.edges) expect(step.diff, `a step at ${step.at.toFixed(3)} s`).toBeLessThanOrEqual(result.motion);
    expect(result.takeover, "the buttons appear with the DOM pages").toBeDefined();
    for (const step of result.takeover!.steps) expect(step).toBeLessThan(takeoverLimit(isMobile));
    await expect(page.getByRole("button", { name: "Put down" })).toBeVisible();
  });

  test("Enter on the hero's Casebook link runs the same motion", async ({ page, isMobile }) => {
    await signedInWithSolves(page);
    await deskReady(page, isMobile);
    await watch(page);
    const link = page.locator(isMobile ? "[data-board-scene]" : "[data-desk-scene]").getByRole("link", { name: "The Casebook" });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL((url) => url.pathname === "/casebook", { timeout: 30_000 });
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 30_000 });
    const m = await marks(page);
    expect(m["opening:start"], "the book was picked up, not cut to open").toBeDefined();
    expect(await sameCanvas(page)).toBe("kept");
  });

  test("the header's link from a Desk scrolled to its shelves goes to the top, then runs the same motion", async ({ page, isMobile }, info) => {
    test.setTimeout(300_000);
    await signedInWithSolves(page);
    await deskReady(page, isMobile);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await watch(page);
    const stop = await screencast(page);
    await page.waitForTimeout(300);
    await headerCasebook(page, isMobile);
    await expect(page).toHaveURL((url) => url.pathname === "/casebook", { timeout: 30_000 });
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 30_000 });
    await page.waitForTimeout(1200);
    const frames = await stop();
    const m = await marks(page);
    expect(m["opening:scrollY"], "at the top before the book lifts").toBe(0);
    expect(await sameCanvas(page)).toBe("kept");
    const result = await steps(frames, m["opening:start"], m.open, await controlBoxes(page));
    await log(info, "from-the-shelves", result);
    skipWhenBusy();
    await save(result.span, info.outputPath("frames"), m["opening:start"]);
    for (const step of result.edges.filter((edge) => edge.at > 0)) expect(step.diff, `a step at ${step.at.toFixed(3)} s`).toBeLessThanOrEqual(result.motion);
    expect(result.takeover, "the buttons appear with the DOM pages").toBeDefined();
    for (const step of result.takeover!.steps) expect(step).toBeLessThan(takeoverLimit(isMobile));
  });

  test("back closes the book and sets it down, forward opens it again, and a URL change mid-motion turns it round", async ({ page, isMobile }, info) => {
    test.setTimeout(300_000);
    await signedInWithSolves(page);
    await deskReady(page, isMobile);
    const rest = await bookPoint(page, isMobile);
    const length = await page.evaluate(() => history.length);
    await headerCasebook(page, isMobile);
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 30_000 });
    await page.waitForTimeout(1000);

    /** The Casebook's own control: back to the Desk the player came from. */
    await watch(page);
    let stop = await screencast(page);
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: "Put down" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/", { timeout: 30_000 });
    await expect(region(page)).toHaveAttribute("data-book-lift", "rest", { timeout: 10_000 });
    await page.waitForTimeout(800);
    let frames = await stop();
    let m = await marks(page);
    expect(await page.evaluate(() => history.length), "Put down went back, adding no entry").toBe(length + 1);
    expect(await page.evaluate(() => window.scrollY), "the Desk stays at the top where the book is set down").toBe(0);
    let result = await steps(frames, m["closing:start"], m.rest);
    await log(info, "put-down", result);
    skipWhenBusy();
    await save(result.span, info.outputPath("put-down"), m["closing:start"]);
    for (const step of result.edges) expect(step.diff, `a step at ${step.at.toFixed(3)} s`).toBeLessThanOrEqual(result.motion);
    await expect(sceneOf(page, isMobile)).toHaveAttribute("data-anchors", /(?:^| )casebook:/, { timeout: 10_000 });
    const back = await bookPoint(page, isMobile);
    expect(Math.hypot(back.x - rest.x, back.y - rest.y), "set down where it was").toBeLessThan(1);

    /** The browser's forward opens it again, and its back closes it. */
    await watch(page);
    await page.goForward();
    await expect(page).toHaveURL((url) => url.pathname === "/casebook", { timeout: 30_000 });
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 30_000 });
    expect((await marks(page))["opening:start"], "forward picks it up").toBeDefined();
    await page.waitForTimeout(1000);
    await watch(page);
    stop = await screencast(page);
    await page.waitForTimeout(300);
    await page.goBack();
    await expect(region(page)).toHaveAttribute("data-book-lift", "rest", { timeout: 10_000 });
    await page.waitForTimeout(800);
    frames = await stop();
    m = await marks(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    result = await steps(frames, m["closing:start"], m.rest);
    await log(info, "browser-back", result);
    skipWhenBusy();
    await save(result.span, info.outputPath("browser-back"), m["closing:start"]);
    for (const step of result.edges) expect(step.diff, `a step at ${step.at.toFixed(3)} s`).toBeLessThanOrEqual(result.motion);

    /** Back while it opens turns it round from where it is; a press while it moves is ignored. */
    await expect(region(page)).toHaveAttribute("data-book-painted", "true", { timeout: 30_000 });
    await watch(page);
    stop = await screencast(page);
    await page.waitForTimeout(300);
    await headerCasebook(page, isMobile);
    await expect(region(page)).toHaveAttribute("data-book-lift", "opening", { timeout: 30_000 });
    await page.waitForTimeout(500);
    await page.goBack();
    await expect(region(page)).toHaveAttribute("data-book-lift", "closing", { timeout: 10_000 });
    await (isMobile ? page.touchscreen.tap(rest.x, rest.y) : page.mouse.click(rest.x, rest.y));
    await expect(region(page)).toHaveAttribute("data-book-lift", "rest", { timeout: 10_000 });
    await page.waitForTimeout(800);
    frames = await stop();
    m = await marks(page);
    expect(m.open, "turned round before it was open").toBeUndefined();
    expect(new URL(page.url()).pathname, "the press during the motion was ignored").toBe("/");
    result = await steps(frames, m["opening:start"], m.rest);
    await log(info, "turned-round", result);
    skipWhenBusy();
    await save(result.span, info.outputPath("turned-round"), m["opening:start"]);
    for (const step of result.edges.filter((edge) => edge.at > 0)) expect(step.diff, `a step at ${step.at.toFixed(3)} s`).toBeLessThanOrEqual(result.motion);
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
