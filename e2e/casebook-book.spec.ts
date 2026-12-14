import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { seedCasebook } from "./helpers/casebook";
import { flatDeskFor } from "./helpers/db";

/**
 * The Casebook as a book in the Desk's scene (T249): `/casebook` opens the book in hand, its pages turn by pointer,
 * touch, keys and the Previous / Next pair, the URL names the page, and the Desk's URLs never show a page. These wait
 * for the scene to draw, so they are `@visual`: local only, never in CI (T222).
 */

/**
 * A hardware GPU (ANGLE on Metal on a Mac), as T247's chest check. With software GL (SwiftShader, headless Chromium's
 * default) the GPU process rasterises the Desk's whole scene on the CPU, which the CPU throttle does not touch: a turn's
 * first frame then waits 67 to 100 ms on `ReadPixels`, measuring this machine rather than a phone's slower CPU. The
 * whole file runs on it: every test here is `@visual`, so local only, and the art is judged as a GPU draws it.
 */
const GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
test.use({ launchOptions: { args: GPU } });

const region = (page: Page) => page.locator("[data-book-region]");
const stopOf = async (page: Page) => Number(await region(page).getAttribute("data-book-stop"));

/** Opens `/casebook` (with a hash) and waits for the book to be held open with its pages placed and painted. */
async function openBook(page: Page, hash = "") {
  await page.goto(`/casebook${hash}`);
  await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 60_000 });
  await settled(page);
}

async function settled(page: Page) {
  await expect(region(page)).toHaveAttribute("data-book-turning", "false", { timeout: 10_000 });
  await expect(region(page)).toHaveAttribute("data-book-painted", "true", { timeout: 20_000 });
  await page.waitForTimeout(1200);
}

/** The ids of the pages fully shown on the spread. */
const shown = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-book-page]")]
      .filter((node) => getComputedStyle(node.parentElement!).opacity === "1")
      .map((node) => node.dataset.bookPage),
  );

/** The box of a shown page on screen, for presses at its edges. */
async function box(page: Page, side: "first" | "last") {
  const boxes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-book-page]")]
      .filter((node) => getComputedStyle(node.parentElement!).opacity === "1")
      .map((node) => {
        const rect = node.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      }),
  );
  return side === "first" ? boxes[0] : boxes[boxes.length - 1];
}

async function swipe(page: Page, from: number, to: number, y: number) {
  const client = await page.context().newCDPSession(page);
  const point = (type: "touchStart" | "touchMove" | "touchEnd", x: number) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await point("touchStart", from);
  for (const step of [0.2, 0.4, 0.6, 0.8, 1]) await point("touchMove", from + (to - from) * step);
  await point("touchEnd", to);
}

async function signedInWithSolves(page: Page) {
  const email = uniqueEmail("book");
  await signUp(page, email, "Ada Lovelace");
  await seedCasebook(email);
}

async function headerCasebook(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Casebook" }).click();
  } else {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Casebook" }).click();
  }
}

test.describe("the Casebook as a book", { tag: "@visual" }, () => {
  test.slow();

  test("opens at the first spread on a reload, with every section on its pages", async ({ page, isMobile }, info) => {
    test.setTimeout(300_000);
    await signedInWithSolves(page);
    for (const theme of ["paper", "ink"] as const) {
      await page.emulateMedia({ colorScheme: theme === "ink" ? "dark" : "light" });
      await openBook(page);
      expect(await stopOf(page)).toBe(0);
      expect(await shown(page)).toEqual(isMobile ? ["contents"] : ["contents", "tiles"]);
      const keys = await page.locator("[data-book-page]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-book-page")));
      expect(keys).toEqual(expect.arrayContaining(["contents", "tiles", "charts", "activity", "strongest", "types", "speed", "categories", "recent"]));
      for (let stop = 0; ; stop++) {
        await page.screenshot({ path: info.outputPath(`${theme}-${stop}.png`) });
        const next = page.getByRole("button", { name: "Next", exact: true });
        if (await next.isDisabled()) break;
        await next.click();
        await expect(region(page)).toHaveAttribute("data-book-stop", String(stop + 1));
        await settled(page);
      }
    }
  });

  test("follows the URL inside the stage: the book link and the header open it, back shows the Desk", async ({ page, isMobile }) => {
    await signedInWithSolves(page);
    await page.goto("/");
    const scene = page.locator(isMobile ? "[data-board-scene]" : "[data-desk-scene]");
    await expect(scene).toHaveAttribute(isMobile ? "data-board-scene" : "data-desk-scene", "webgl", { timeout: 60_000 });
    const id = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("[data-desk-scene] canvas, [data-board-scene] canvas")!;
      canvas.dataset.stageId = "kept";
      return canvas.dataset.stageId;
    });
    const sameCanvas = () => page.evaluate(() => document.querySelector<HTMLCanvasElement>("[data-desk-scene] canvas, [data-board-scene] canvas")?.dataset.stageId);

    if (!isMobile) {
      await expect(scene).toHaveAttribute("data-anchors", /casebook:/);
      const anchors = (await scene.getAttribute("data-anchors"))!;
      const [, ax, ay] = /(?:^| )casebook:([\d.]+),([\d.]+)/.exec(anchors)!;
      const rect = (await scene.boundingBox())!;
      await page.mouse.click(rect.x + Number(ax) * rect.width, rect.y + Number(ay) * rect.height);
      await expect(page).toHaveURL(/\/casebook(#[a-z-]+)?$/, { timeout: 30_000 });
      await expect(region(page)).toHaveAttribute("data-book-held", "true");
      expect(await sameCanvas()).toBe(id);
      await page.goBack();
      await expect(page).toHaveURL((url) => url.pathname === "/", { timeout: 30_000 });
      await expect(page.getByRole("heading", { level: 1, name: "Your Desk" })).toBeVisible();
      expect(await sameCanvas()).toBe(id);
      /** A press while the book is set down is ignored (T250): wait for it to rest. */
      await expect(region(page)).toHaveAttribute("data-book-lift", "rest", { timeout: 30_000 });
    }

    await page.evaluate(() => window.scrollTo(0, 240));
    await headerCasebook(page, isMobile);
    await expect(page).toHaveURL(/\/casebook(#[a-z-]+)?$/, { timeout: 30_000 });
    await expect(region(page)).toHaveAttribute("data-book-held", "true");
    expect(await sameCanvas()).toBe(id);
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === "/", { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1, name: "Your Desk" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your favourites" })).toBeVisible();
    expect(await sameCanvas()).toBe(id);
    /** The book was picked up from the top of the page (T250), so it is set down there. */
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("turns by keys, the Previous / Next pair, tap, pointer drag or swipe, and a short drag falls back", async ({ page, isMobile }) => {
    await signedInWithSolves(page);
    await openBook(page);

    await region(page).focus();
    const heading = page.getByRole("heading", { level: 1, name: /Casebook/ });
    for (const [key, to] of [["ArrowRight", 1], ["PageDown", 2], ["ArrowLeft", 1], ["PageUp", 0]] as const) {
      await page.keyboard.press(key);
      if (to === 1 && key === "ArrowRight") {
        /** The leaf rises through the top of the frame, so the heading steps aside for it; the easel's slide leaves it. */
        await expect(region(page)).toHaveAttribute("data-book-turning", "true");
        await expect(region(page)).toHaveAttribute("data-book-leaf", String(!isMobile));
        await expect(heading).toHaveCSS("opacity", isMobile ? "1" : "0");
      }
      await expect(region(page)).toHaveAttribute("data-book-stop", String(to));
      await settled(page);
      await expect(heading).toHaveCSS("opacity", "1");
    }

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(region(page)).toHaveAttribute("data-book-stop", "1");
    await settled(page);
    await page.getByRole("button", { name: "Previous", exact: true }).click();
    await expect(region(page)).toHaveAttribute("data-book-stop", "0");
    await settled(page);

    const right = await box(page, "last");
    const y = right.y + right.height * 0.8;
    if (isMobile) await page.touchscreen.tap(right.x + right.width * 0.9, y);
    else await page.mouse.click(right.x + right.width * 0.9, y);
    await expect(region(page)).toHaveAttribute("data-book-stop", "1");
    await settled(page);

    const page2 = await box(page, "last");
    const edge = page2.x + page2.width * 0.97;
    if (isMobile) {
      await swipe(page, page2.x + page2.width * 0.8, page2.x + page2.width * 0.1, page2.y + page2.height * 0.5);
      await expect(region(page)).toHaveAttribute("data-book-stop", "2");
      await settled(page);
      await swipe(page, page2.x + page2.width * 0.8, page2.x + page2.width * 0.65, page2.y + page2.height * 0.5);
    } else {
      await page.mouse.move(edge, page2.y + page2.height * 0.6);
      await page.mouse.down();
      for (const step of [0.25, 0.5, 0.75, 1]) await page.mouse.move(edge - page2.width * 1.4 * step, page2.y + page2.height * 0.6);
      await page.mouse.up();
      await expect(region(page)).toHaveAttribute("data-book-stop", "2");
      await settled(page);
      await page.mouse.move(edge, page2.y + page2.height * 0.6);
      await page.mouse.down();
      await page.mouse.move(edge - page2.width * 0.2, page2.y + page2.height * 0.6, { steps: 4 });
      await page.mouse.up();
    }
    await settled(page);
    expect(await stopOf(page), "a short drag falls back").toBe(2);
  });

  test("text is selectable, every page is in the accessibility tree, and focus turns to its page", async ({ page }) => {
    await signedInWithSolves(page);
    await openBook(page);
    const figure = page.getByRole("article", { name: /Streaks and totals/ }).locator("dd").first();
    const selected = await figure.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      return selection.toString();
    });
    expect(selected).toBe("6");

    const tree = await page.locator("[data-book-region]").ariaSnapshot();
    for (const name of ["Contents", "Streaks and totals", "Solves", "Activity", "By category", "Recent solves"]) expect(tree).toContain(name);

    const { violations } = await new AxeBuilder({ page }).include("[data-book-region]").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join(", ")}`)).toEqual([]);

    const before = await stopOf(page);
    const link = page.locator("[data-book-page=recent] a").first();
    await link.focus();
    await expect.poll(() => stopOf(page)).not.toBe(before);
    await settled(page);
    expect(await shown(page)).toContain("recent");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await settled(page);
    const focusedPage = await page.evaluate(() => document.activeElement?.closest("[data-book-page]")?.getAttribute("data-book-page"));
    if (focusedPage) expect(await shown(page)).toContain(focusedPage);
  });

  test("a hash opens its page, a turn replaces it, and back and forward keep the page", async ({ page, isMobile }) => {
    await signedInWithSolves(page);
    for (const key of ["tiles", "charts", "activity", "strongest", "types", "speed", "categories", "recent"]) {
      await openBook(page, `#${key}`);
      expect(await shown(page), key).toContain(key);
    }

    await page.goto("/");
    await headerCasebook(page, isMobile);
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 60_000 });
    await settled(page);
    const length = await page.evaluate(() => history.length);
    await region(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(region(page)).toHaveAttribute("data-book-stop", "1");
    await settled(page);
    await page.keyboard.press("ArrowRight");
    await expect(region(page)).toHaveAttribute("data-book-stop", "2");
    await settled(page);
    await expect.poll(() => new URL(page.url()).hash).toBe(isMobile ? "#charts" : "#strongest");
    const hash = new URL(page.url()).hash;
    expect(await page.evaluate(() => history.length)).toBe(length);
    const pagesThere = await shown(page);
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === "/", { timeout: 30_000 });
    await page.goForward();
    await expect(page).toHaveURL((url) => url.pathname === "/casebook" && url.hash === hash, { timeout: 30_000 });
    await settled(page);
    expect(await shown(page)).toEqual(pagesThere);

    await page.goto("/puzzles");
    await headerCasebook(page, isMobile);
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 60_000 });
    await settled(page);
    await region(page).focus();
    await page.keyboard.press("ArrowRight");
    await settled(page);
    const there = new URL(page.url()).hash;
    await page.goBack();
    await expect(page).toHaveURL(/\/puzzles$/, { timeout: 30_000 });
    await page.goForward();
    await expect(page).toHaveURL((url) => url.pathname === "/casebook" && url.hash === there, { timeout: 30_000 });
    await settled(page);
    expect(await shown(page)).toContain(there.slice(1));
  });

  test("Plain view puts the book down in place, releases the canvas, and 3D view brings a fresh one back", async ({ page }, info) => {
    const email = uniqueEmail("book-plain");
    await signUp(page, email, "Ada Lovelace");
    await seedCasebook(email);
    await openBook(page);
    await page.screenshot({ path: info.outputPath("book-with-switch.png") });
    await page.locator("canvas").evaluate((canvas) => {
      canvas.addEventListener("webglcontextlost", () => ((window as unknown as { __released?: boolean }).__released = true));
    });
    await page.getByRole("button", { name: "Plain view" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-flat-desk", "");
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /Streaks and totals/ })).toBeVisible();
    await expect(page.locator("[data-book-page]").first()).toHaveCSS("transform", "none");
    await expect.poll(() => page.evaluate(() => (window as unknown as { __released?: boolean }).__released ?? false)).toBe(true);
    await expect.poll(() => flatDeskFor(email)).toBe(true);
    await expect(page.getByRole("button", { name: "3D view" })).toBeFocused();
    await page.screenshot({ path: info.outputPath("flat-casebook.png"), fullPage: true });

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-flat-desk", "");
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.getByRole("button", { name: "3D view" }).click();
    await expect(region(page)).toHaveAttribute("data-book-held", "true", { timeout: 60_000 });
    await expect(page.locator("canvas")).toHaveCount(1);
    await expect.poll(() => flatDeskFor(email)).toBe(false);

    await page.goto("/");
    await expect(page.locator("[data-desk-scene=webgl], [data-board-scene=webgl]").first()).toBeAttached({ timeout: 60_000 });
    await page.getByRole("button", { name: "Plain view" }).click();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "Today", exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("flat-desk.png") });
    await page.getByRole("button", { name: "3D view" }).click();
    await expect(page.locator("[data-desk-scene=webgl], [data-board-scene=webgl]").first()).toBeAttached({ timeout: 60_000 });
  });

  test("the Desk's URLs keep the pages out of the accessibility tree", async ({ page }) => {
    await signedInWithSolves(page);
    await page.goto("/");
    await page.waitForTimeout(3000);
    const tree = await page.locator("body").ariaSnapshot();
    expect(tree).not.toContain("Streaks and totals");
    expect(tree).not.toContain("Recent solves");
  });
});

test.describe("the Casebook's page turn", { tag: ["@visual", "@perf"] }, () => {
  test("frame times of four page turns on the throttled phone", async ({ page, browserName, isMobile }, info) => {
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
    /** Three fresh loads, so each repeat's first turn is a first turn: the leaf's warm-up is part of what is measured. */
    const turns: number[][] = [];
    for (let repeat = 0; repeat < 3; repeat++) {
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await openBook(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await region(page).focus();
      for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft", "ArrowLeft"]) {
        await page.evaluate(() => {
          const store = window as unknown as { __frames: number[]; __sampling: boolean };
          store.__frames = [];
          store.__sampling = true;
          let last = performance.now();
          const tick = (now: number) => {
            store.__frames.push(now - last);
            last = now;
            if (store.__sampling) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        await page.keyboard.press(key);
        await expect(region(page)).toHaveAttribute("data-book-turning", "true");
        await expect(region(page)).toHaveAttribute("data-book-turning", "false", { timeout: 10_000 });
        turns.push(
          await page.evaluate(() => {
            const store = window as unknown as { __frames: number[]; __sampling: boolean };
            store.__sampling = false;
            return store.__frames.slice(1);
          }),
        );
        await expect(region(page)).toHaveAttribute("data-book-painted", "true", { timeout: 30_000 });
        await page.waitForTimeout(500);
      }
    }
    const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
    const deltas = turns.flat();
    /** Frames that missed a 60 Hz vsync. */
    const dropped = deltas.filter((delta) => delta > 25).length;
    const line = `${renderer}\npage turn, 4x CPU, 3 x 4 turns, ${deltas.length} frames: median ${median(deltas).toFixed(1)} ms, worst ${Math.max(...deltas).toFixed(1)} ms, ${dropped} dropped (${((100 * dropped) / deltas.length).toFixed(1)} %)\n${turns
      .map((turn, i) => `repeat ${Math.floor(i / 4) + 1} turn ${(i % 4) + 1}: median ${median(turn).toFixed(1)}, worst ${Math.max(...turn).toFixed(1)} at ${turn.indexOf(Math.max(...turn))}/${turn.length}`)
      .join("\n")}`;
    console.log(line);
    await info.attach("frame-times", { body: line, contentType: "text/plain" });
    expect(median(deltas)).toBeLessThanOrEqual(16.7);
    expect(Math.max(...deltas)).toBeLessThanOrEqual(50);
    /** One frame in twenty: a stray stall over twelve turns, as T247's check allows. */
    expect(dropped / deltas.length).toBeLessThanOrEqual(0.05);
  });
});
