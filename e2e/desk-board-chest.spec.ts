import { expect, type Locator, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { hiddenPuzzle } from "./helpers/content";
import { checkSolved, openPuzzle, typeAnagram } from "./helpers/solve";

/**
 * The plan chest at the easel (T247): the desk's drawers, the note under the pad and the case file on a portrait
 * screen, by touch and by keyboard, and the same drawers on both heroes. Scene interaction specs: local only.
 */

/**
 * A hardware GPU (ANGLE on Metal on a Mac) for every test here. With software GL (SwiftShader, headless Chromium's
 * default) each frame is the CPU rasterising the scene in the GPU process, which the CPU throttle does not touch: the
 * `@perf` check would measure this machine and its load, not a phone's slower CPU (the board's own pick-up then drops
 * 20 to 60 % of its frames from run to run).
 */
const GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];

test.skip(({ isMobile }) => !isMobile, "the easel is the portrait Desk");
test.use({ viewport: { width: 390, height: 844 }, launchOptions: { args: GPU } });

const KEY = { typeKey: "anagram", slug: "under-the-pad", title: "Under the Pad", letters: "keyhole" };
const LOOSE = { typeKey: "odd-one-out", slug: "odds-and-ends", title: "Odds and Ends" };
const CASE = { slug: "the-pawnbrokers-window", title: "The Pawnbroker's Window" };
const SHOTS = ".verification/T247/ac2";

const board = (page: Page) => page.locator("[data-board-scene]");
const caption = (page: Page) => page.locator("[data-easel-caption]");
const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Your Desk" });
const drawerList = (page: Page) => page.getByRole("navigation", { name: "In the drawers" });
const shoot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}.png` });

async function ready(page: Page) {
  await page.goto("/");
  await expect(board(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
  await expect(board(page)).toHaveAttribute("data-anchors", /(^| )chest:/, { timeout: 30_000 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
}

/** Where a published anchor is on screen; the anchors clear while the camera moves and come back at rest. */
async function anchor(scene: Locator, key: string) {
  const pattern = new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`);
  await expect(scene).toHaveAttribute("data-anchors", pattern, { timeout: 15_000 });
  const match = pattern.exec((await scene.getAttribute("data-anchors")) ?? "")!;
  const box = (await scene.boundingBox())!;
  return { x: box.x + Number(match[1]) * box.width, y: box.y + Number(match[2]) * box.height };
}

async function tap(page: Page, key: string) {
  const { x, y } = await anchor(board(page), key);
  await page.touchscreen.tap(x, y);
}

/** Whether the heading's centre takes presses (it is the topmost element there). */
async function headingOnTop(page: Page) {
  const box = (await heading(page).boundingBox())!;
  return page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest("h1") !== null,
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
  );
}

async function solveKey(page: Page) {
  await openPuzzle(page, KEY);
  await typeAnagram(page, KEY.letters);
  await checkSolved(page);
}

test.describe("the plan chest at the easel", { tag: "@visual" }, () => {
  test.beforeAll(async () => {
    await hiddenPuzzle(KEY.typeKey, KEY.slug);
  });

  test("by touch: the note under the pad, a locked drawer, a hidden card and a case file", async ({ page }) => {
    test.setTimeout(240_000);
    await signUp(page, uniqueEmail("chest-touch"));
    await ready(page);
    const scene = board(page);
    await shoot(page, "touch-0-easel");

    await tap(page, "pad");
    await expect(scene).toHaveAttribute("data-open", "under-pad");
    await expect(heading(page).locator("..")).toHaveCSS("opacity", "0");
    await tap(page, "find:[0-9a-f-]+");
    await expect(scene).toHaveAttribute("data-held", /^find:/);
    await expect(caption(page)).toContainText(KEY.title);
    await shoot(page, "touch-1-note");
    await page.getByRole("button", { name: "Open", exact: true }).tap();
    await page.waitForURL(`**/puzzles/${KEY.typeKey}/${KEY.slug}`);
    await typeAnagram(page, KEY.letters);
    await checkSolved(page);

    await ready(page);
    expect(await headingOnTop(page)).toBe(true);
    await tap(page, "chest");
    await expect(scene).toHaveAttribute("data-view", "drawers");
    await expect(heading(page).locator("..")).toHaveCSS("opacity", "0");
    expect(await headingOnTop(page)).toBe(false);
    await expect(page.getByRole("button", { name: "Back to the board", exact: true })).toBeVisible();
    await shoot(page, "touch-2-chest");

    await tap(page, "drawer-right-top");
    await expect(scene).toHaveAttribute("data-tried", "right-top");
    await expect(caption(page)).toContainText("Locked. Opens with 20 solves");
    await shoot(page, "touch-3-locked");

    await tap(page, "drawer-left-top");
    await expect(scene).toHaveAttribute("data-open", "left-top");
    await expect(caption(page)).toContainText(CASE.title);
    await shoot(page, "touch-4-left-top");
    await tap(page, `case:${CASE.slug}`);
    const report = page.getByRole("dialog", { name: CASE.title });
    await expect(report).toBeVisible();
    await shoot(page, "touch-5-case-file");
    await report.getByRole("button", { name: "Close" }).first().tap();
    await expect(report).toBeHidden();
    await page.getByRole("button", { name: "Back to the drawers", exact: true }).tap();
    await expect(scene).not.toHaveAttribute("data-open", /./);

    await tap(page, "drawer-left-middle");
    await expect(scene).toHaveAttribute("data-open", "left-middle");
    await tap(page, "find:[0-9a-f-]+");
    await expect(scene).toHaveAttribute("data-held", /^find:/);
    await expect(page.getByRole("button", { name: "Put back", exact: true })).toBeVisible();
    await expect(caption(page)).toContainText(LOOSE.title);
    await shoot(page, "touch-6-hidden-card");
    await tap(page, "held");
    await page.waitForURL(`**/puzzles/${LOOSE.typeKey}/${LOOSE.slug}`);
    await page.goBack();
    await expect(board(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });

    await ready(page);
    await tap(page, "chest");
    await page.getByRole("button", { name: "Back to the board", exact: true }).tap();
    await expect(scene).toHaveAttribute("data-view", "desk");
    await expect(heading(page).locator("..")).toHaveCSS("opacity", "1");
  });

  test("by keyboard: the same places through the drawer list", async ({ page }) => {
    test.setTimeout(240_000);
    await signUp(page, uniqueEmail("chest-keys"));
    await solveKey(page);
    await ready(page);
    const scene = board(page);
    const place = (name: string) => drawerList(page).getByRole("button", { name: new RegExp(`^${name}`) });

    await place("Under the calendar pad").focus();
    await page.keyboard.press("Enter");
    await expect(scene).toHaveAttribute("data-open", "under-pad");
    await page.keyboard.press("Tab");
    await expect(drawerList(page).getByRole("link", { name: new RegExp(KEY.title) })).toBeFocused();
    await expect(scene).toHaveAttribute("data-held", /^find:/);
    await page.waitForTimeout(1200);
    await shoot(page, "keys-0-note");

    await place("Right top drawer").focus();
    await expect(scene).toHaveAttribute("data-view", "drawers");
    await page.keyboard.press("Enter");
    await expect(scene).toHaveAttribute("data-tried", "right-top");
    await expect(page.locator("[data-board-status]")).toContainText("Right top drawer: Locked. Opens with 20 solves");
    await page.waitForTimeout(1200);
    await shoot(page, "keys-1-locked");

    await place("Left top drawer").focus();
    await page.keyboard.press("Enter");
    await expect(scene).toHaveAttribute("data-open", "left-top");
    await page.keyboard.press("Tab");
    await expect(drawerList(page).getByRole("button", { name: new RegExp(`Case file: ${CASE.title}`) })).toBeFocused();
    await page.keyboard.press("Enter");
    const report = page.getByRole("dialog", { name: CASE.title });
    await expect(report).toBeVisible();
    await shoot(page, "keys-2-case-file");
    await page.keyboard.press("Escape");
    await expect(report).toBeHidden();

    await place("Left middle drawer").focus();
    await page.keyboard.press("Enter");
    await expect(scene).toHaveAttribute("data-open", "left-middle");
    await page.keyboard.press("Tab");
    const find = drawerList(page).getByRole("link", { name: new RegExp(LOOSE.title) });
    await expect(find).toBeFocused();
    await expect(scene).toHaveAttribute("data-held", /^find:/);
    await page.waitForTimeout(1200);
    await shoot(page, "keys-3-hidden-card");
    await page.keyboard.press("Escape");
    await expect(scene).not.toHaveAttribute("data-held", /./);
    await expect(find).toBeFocused();
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/puzzles/${LOOSE.typeKey}/${LOOSE.slug}`);
    await page.goBack();
    await page.waitForURL((url) => url.pathname === "/");
  });

  test("a drawer opened by solving is open on the easel and on the desk", async ({ page }) => {
    test.setTimeout(180_000);
    await signUp(page, uniqueEmail("chest-both"));
    await ready(page);
    await tap(page, "chest");
    await tap(page, "drawer-left-top");
    await expect(board(page)).toHaveAttribute("data-tried", "left-top");

    await solveKey(page);
    await ready(page);
    await tap(page, "chest");
    await tap(page, "drawer-left-top");
    await expect(board(page)).toHaveAttribute("data-open", "left-top");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: ".verification/T247/ac3-easel.png" });

    await page.setViewportSize({ width: 844, height: 390 });
    const desk = page.locator("[data-desk-scene]");
    await expect(desk).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
    await expect(desk).toHaveAttribute("data-anchors", /casebook:/);
    await page.getByRole("button", { name: "Look at the drawers" }).tap();
    const pattern = /(?:^| )drawer-left-top:([\d.]+),([\d.]+)/;
    await expect(desk).toHaveAttribute("data-anchors", pattern, { timeout: 15_000 });
    const match = pattern.exec((await desk.getAttribute("data-anchors")) ?? "")!;
    const box = (await desk.boundingBox())!;
    await page.touchscreen.tap(box.x + Number(match[1]) * box.width, box.y + Number(match[2]) * box.height);
    await expect(desk).toHaveAttribute("data-open", "left-top");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: ".verification/T247/ac3-desk.png" });
  });
});

/**
 * Frame times while a move plays: every animation frame for the move's `ms` after `act`, the first two dropped (the
 * input's own).
 */
async function frames(page: Page, act: () => Promise<void>, ms: number) {
  await page.evaluate(() => {
    const record = window as unknown as { __deltas: number[]; __measuring: boolean };
    record.__deltas = [];
    record.__measuring = true;
    let last = performance.now();
    const tick = (now: number) => {
      if (!record.__measuring) return;
      record.__deltas.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await act();
  await page.waitForTimeout(ms);
  const deltas = await page.evaluate(() => {
    const record = window as unknown as { __deltas: number[]; __measuring: boolean };
    record.__measuring = false;
    return record.__deltas;
  });
  return deltas.slice(2);
}

/** A move's frames over every repeat: the median, the worst, and the share that missed a 60 Hz vsync (over 25 ms). */
function pace(deltas: number[]) {
  const sorted = [...deltas].sort((a, b) => a - b);
  const dropped = deltas.filter((delta) => delta > 25).length;
  return { median: sorted[Math.floor(sorted.length / 2)], worst: sorted.at(-1)!, dropped, share: dropped / deltas.length };
}


test.describe("on a throttled phone", () => {
  test("the chest's moves keep frame as the board's pick-up does", { tag: "@perf" }, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "CPU throttling is Chromium's");
    test.setTimeout(240_000);
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none";
    });
    test.skip(/swiftshader|llvmpipe|software|none/i.test(renderer), `needs a hardware GPU, got ${renderer}`);
    await signUp(page, uniqueEmail("chest-perf"));
    await ready(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.waitForTimeout(1000);
    const scene = board(page);
    /** Each move's length: the hand's 60 ms lead and 260 ms rise, the camera's 700 ms ease, and a frame or two to land. */
    const HAND_MS = 400;
    const LOOK_MS = 750;
    const moves = { pickUp: [] as number[], lower: [] as number[], open: [] as number[], take: [] as number[] };
    for (let round = 0; round < 3; round++) {
      moves.pickUp.push(...(await frames(page, () => tap(page, "card0"), HAND_MS)));
      await expect(scene).toHaveAttribute("data-held", "0");
      await page.getByRole("button", { name: "Put back", exact: true }).tap();
      await expect(scene).toHaveAttribute("data-anchors", /(^| )chest:/, { timeout: 15_000 });
      moves.lower.push(...(await frames(page, () => tap(page, "chest"), LOOK_MS)));
      await expect(scene).toHaveAttribute("data-view", "drawers");
      moves.open.push(...(await frames(page, () => tap(page, "drawer-left-middle"), LOOK_MS)));
      await expect(scene).toHaveAttribute("data-open", "left-middle");
      moves.take.push(...(await frames(page, () => tap(page, "find:[0-9a-f-]+"), HAND_MS)));
      await expect(scene).toHaveAttribute("data-held", /^find:/);
      await page.getByRole("button", { name: "Put back", exact: true }).tap();
      await page.getByRole("button", { name: "Back to the board", exact: true }).tap();
      await expect(scene).toHaveAttribute("data-anchors", /(^| )card0:/, { timeout: 15_000 });
    }
    const pickUp = pace(moves.pickUp);
    const line = (name: string, f: ReturnType<typeof pace>) =>
      `${name}: median ${f.median.toFixed(1)} ms, worst ${f.worst.toFixed(1)} ms, ${f.dropped} dropped (${Math.round(f.share * 100)} %)`;
    const chest = { "lower to the chest": pace(moves.lower), "open a drawer": pace(moves.open), "take a card": pace(moves.take) };
    console.log([renderer, line("board pick-up", pickUp), ...Object.entries(chest).map(([name, f]) => line(name, f))].join("\n"));
    /** One frame in twenty: a single stray stall over three repeats of a short move. */
    const SLACK = 0.05;
    for (const move of Object.values(chest)) {
      expect(move.median).toBeLessThanOrEqual(pickUp.median + 1);
      expect(move.share).toBeLessThanOrEqual(pickUp.share + SLACK);
    }
  });
});
