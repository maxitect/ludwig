import { expect, type Locator, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, sudokuPuzzle } from "./helpers/content";
import { checkSolved, openPuzzle, typeAnagram } from "./helpers/solve";
import { forceContext } from "./helpers/webgl";

const THREE_MARKER = "THREE.";

const saved = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      "next-action" in response.request().headers() &&
      response.status() === 200,
  );

/** Two puzzles in progress: the anagram, then the sudoku, so the sudoku is the most recent. */
async function twoInProgress(page: Page) {
  const anagram = await anagramPuzzle();
  await openPuzzle(page, anagram);
  const first = saved(page);
  await typeAnagram(page, anagram.letters.slice(0, 2));
  await first;
  const sudoku = await sudokuPuzzle();
  const empty = sudoku.solution.find(
    ({ row, col }) => !sudoku.givens.some((g) => g.row === row && g.col === col),
  )!;
  await openPuzzle(page, sudoku);
  await page
    .locator(`[role="gridcell"][aria-label^="Row ${empty.row + 1}, column ${empty.col + 1},"]`)
    .click();
  const second = saved(page);
  await page.keyboard.press(String(empty.digit === 1 ? 2 : 1));
  await second;
  return { anagram, sudoku };
}

const hero = (page: Page) => page.locator("[data-desk-scene]");

async function ready(page: Page) {
  await expect(hero(page)).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
  await expect(hero(page)).toHaveAttribute("data-anchors", /casebook:/);
}

/** Where a pile, the Casebook or a held sheet is on screen, from the scene's published anchors. */
async function anchor(scene: Locator, key: string) {
  const anchors = (await scene.getAttribute("data-anchors")) ?? "";
  const match = new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`).exec(anchors);
  if (!match) throw new Error(`no anchor ${key} in "${anchors}"`);
  const box = (await scene.boundingBox())!;
  return { x: Number(match[1]) * box.width, y: Number(match[2]) * box.height };
}

/** Waits for the scene to settle with the given anchor published, then presses it. */
async function press(scene: Locator, key: string) {
  await expect(scene).toHaveAttribute("data-anchors", new RegExp(`(^| )${key}:`));
  await scene.click({ position: await anchor(scene, key) });
}

const pileLinks = (page: Page, name: string) =>
  page.getByRole("navigation", { name, exact: true }).getByRole("link");

const threeRequests = (page: Page) => {
  const urls: string[] = [];
  page.on("response", async (response) => {
    if (!response.url().endsWith(".js")) return;
    const body = await response.text().catch(() => "");
    if (body.includes(THREE_MARKER)) urls.push(response.url());
  });
  return urls;
};

/**
 * The scene-interaction specs wait for the scene to draw, so they are @visual: local only, never in CI (T222). Other jobs
 * on the machine can delay that first frame past any budget, so each @visual describe retries once (T280).
 */
test.describe("the working desk", { tag: "@visual" }, () => {
  test.describe.configure({ retries: 1 });
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board (desk-board.spec.ts)");
  test.slow();
  test.use({ viewport: { width: 1280, height: 800 } });

  test("piles are picked up, sifted, opened and put down by pointer", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-pointer"));
    const { anagram, sudoku } = await twoInProgress(page);
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    const continuing = pileLinks(page, "Continue");
    await expect(continuing).toHaveText([
      new RegExp(sudoku.title),
      new RegExp(anagram.title),
    ]);
    await expect(page.getByRole("region", { name: "Continue" })).toBeHidden();

    await press(scene, "continue");
    await expect(scene).toHaveAttribute("data-held", "continue");
    await expect(page.locator("[data-desk-status]")).toContainText(`Holding Continue: ${sudoku.title}, sheet 1 of 2`);

    await press(scene, "next");
    await expect(page.locator("[data-desk-status]")).toContainText(`${anagram.title}, sheet 2 of 2`);
    await press(scene, "previous");
    await expect(page.locator("[data-desk-status]")).toContainText(`${sudoku.title}, sheet 1 of 2`);

    await scene.click({ position: { x: 20, y: 20 } });
    await expect(scene).not.toHaveAttribute("data-held");

    for (const key of ["today", "week", "recommended"]) {
      const anchors = (await scene.getAttribute("data-anchors")) ?? "";
      if (!anchors.includes(`${key}:`)) continue;
      await press(scene, key);
      await expect(scene).toHaveAttribute("data-held", key);
      await page.getByRole("button", { name: "Put down" }).click();
      await expect(scene).not.toHaveAttribute("data-held");
    }

    await press(scene, "continue");
    await press(scene, "front");
    await page.waitForURL(`**/puzzles/sudoku/${sudoku.slug}`);
  });

  test("the keyboard picks up with Tab, sifts with Tab and arrows, opens with Enter and puts down with Escape", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-keys"));
    const { anagram, sudoku } = await twoInProgress(page);
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    const [first, second] = await pileLinks(page, "Continue").all();

    await first.focus();
    await expect(scene).toHaveAttribute("data-held", "continue");
    await expect(first).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Tab");
    await expect(second).toBeFocused();
    await expect(page.locator("[data-desk-status]")).toContainText(`${anagram.title}, sheet 2 of 2`);
    await page.keyboard.press("ArrowLeft");
    await expect(first).toBeFocused();
    await expect(page.locator("[data-desk-status]")).toContainText(`${sudoku.title}, sheet 1 of 2`);
    await page.keyboard.press("ArrowRight");
    await expect(second).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(scene).not.toHaveAttribute("data-held");
    await expect(first).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(scene).toHaveAttribute("data-held", "continue");
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/puzzles/anagram/${anagram.slug}`);
  });

  test("the Casebook, the out-tray and the streak pad follow the account", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-tray"));
    await page.goto("/");
    await ready(page);
    const casebook = page.getByRole("link", { name: "The Casebook", exact: true });
    await expect(casebook).toHaveAttribute("href", "/casebook");
    await expect(page.getByRole("navigation", { name: "Also on the desk" })).toContainText("0 solved · streak 0");

    const anagram = await anagramPuzzle();
    await openPuzzle(page, anagram);
    await typeAnagram(page, anagram.letters);
    await checkSolved(page);
    await page.goto("/");
    await ready(page);
    await expect(page.getByRole("navigation", { name: "Also on the desk" })).toContainText("1 solved · streak 1");
    await press(hero(page), "casebook");
    await page.waitForURL((url) => url.pathname === "/casebook");
  });

  test("a pile in hand survives the desk changing under it on a client navigation (T307)", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const push = (href: string) =>
      page.evaluate(
        (to) => (window as unknown as { next: { router: { push(href: string): void } } }).next.router.push(to),
        href,
      );
    await signUp(page, uniqueEmail("desk-redealt"));
    await page.goto("/");
    await ready(page);
    await expect(page.getByRole("navigation", { name: "Continue", exact: true })).toHaveCount(0);
    await page.locator('nav[aria-labelledby^="desk-pile-"]').first().getByRole("link").last().focus();
    await expect(hero(page)).toHaveAttribute("data-held", /./);

    const anagram = await anagramPuzzle();
    await push(`/puzzles/anagram/${anagram.slug}`);
    await expect(page.getByRole("heading", { name: anagram.title }).first()).toBeVisible();
    const started = saved(page);
    await typeAnagram(page, anagram.letters.slice(0, 2));
    await started;
    await push("/");

    await expect(pileLinks(page, "Continue")).toHaveCount(1);
    await ready(page);
    await press(hero(page), "continue");
    await expect(page.locator("[data-desk-status]")).toContainText(`Holding Continue: ${anagram.title}, sheet 1 of 1`);
    expect(errors).toEqual([]);
  });

  test("the scene chunk loads after hydration", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-chunk"));
    const three = threeRequests(page);
    await page.goto("/");
    await ready(page);
    await expect.poll(() => three.length).toBeGreaterThan(0);
  });
});

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Your Desk" });

test("the Desk's heading is real text over the scene, on its own box", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have the drawing board (desk-board.spec.ts)");
  await page.setViewportSize({ width: 1440, height: 900 });
  await signUp(page, uniqueEmail("desk-heading-style"));
  await page.goto("/");
  const title = heading(page);
  await expect(title).toBeVisible();
  const style = await title.evaluate((node) => {
    const group = node.parentElement!;
    const box = group.getBoundingClientRect();
    const computed = getComputedStyle(group);
    return {
      pointerEvents: computed.pointerEvents,
      userSelect: getComputedStyle(node).userSelect,
      cursor: computed.cursor,
      width: box.width,
      viewport: window.innerWidth,
    };
  });
  expect(style.pointerEvents).not.toBe("none");
  expect(style.userSelect).not.toBe("none");
  expect(style.cursor).toBe("text");
  expect(style.width).toBeLessThan(style.viewport / 2);
});

test.describe("the Desk's heading over the drawn scene", { tag: "@visual" }, () => {
  test.describe.configure({ retries: 1 });
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board (desk-board.spec.ts)");
  test.slow();
  test.use({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });

  test("is selected, copied and leaves the scene around it pressable", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-heading"));
    await twoInProgress(page);
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    const title = heading(page);
    const box = (await title.boundingBox())!;
    const y = box.y + box.height / 2;
    const selected = () => page.evaluate(() => window.getSelection()?.toString() ?? "");

    for (const theme of ["paper", "ink"]) {
      await page.evaluate((value) => document.documentElement.setAttribute("data-theme", value), theme);
      await page.mouse.move(box.x + 1, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 1, y, { steps: 8 });
      await page.mouse.up();
      expect((await selected()).trim().toLowerCase()).toBe("your desk");
      await page.screenshot({ path: `.verification/T230/selection-${theme}.png` });
      await page.keyboard.press("ControlOrMeta+c");
      expect((await page.evaluate(() => navigator.clipboard.readText())).trim().toLowerCase()).toBe("your desk");
      await page.mouse.click(5, 450);
      await page.evaluate(() => window.getSelection()?.removeAllRanges());
    }
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "paper"));

    await title.dblclick({ position: { x: box.width * 0.15, y: box.height / 2 } });
    expect((await selected()).trim().toLowerCase()).toMatch(/^(your|desk)$/);
    await title.click({ clickCount: 3 });
    expect((await selected()).trim().toLowerCase()).toBe("your desk");

    await page.evaluate(() => window.getSelection()?.removeAllRanges());
    for (const x of [box.x - 40, box.x + box.width + 40]) {
      await page.mouse.click(x, y);
      expect(await selected()).toBe("");
      await expect(scene).not.toHaveAttribute("data-held");
    }

    await press(scene, "continue");
    await expect(scene).toHaveAttribute("data-held", "continue");
    const front = await page.locator("[data-desk-status]").textContent();
    await page.mouse.move(box.x + 1, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, 450, { steps: 10 });
    await page.mouse.move(box.x + box.width / 2 - 400, 600, { steps: 10 });
    await page.mouse.up();
    await expect(scene).toHaveAttribute("data-held", "continue");
    await expect(page.locator("[data-desk-status]")).toHaveText(front!);
  });

  test("while a drawer is open the faded heading takes no presses", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-heading-drawer"));
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    const title = heading(page);
    const box = (await title.boundingBox())!;
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const topIsHeading = () =>
      page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("h1") !== null, centre);
    expect(await topIsHeading()).toBe(true);

    await page.getByRole("button", { name: "Look at the drawers" }).click();
    await press(scene, "drawer-left-middle");
    await expect(scene).toHaveAttribute("data-open", "left-middle");
    await expect(title.locator("..")).toHaveCSS("opacity", "0");
    expect(await topIsHeading()).toBe(false);
    await expect(page.locator("[data-desk-note]")).toHaveCSS("cursor", "text");
  });
});

test.describe("a lost WebGL context", { tag: "@visual" }, () => {
  test.describe.configure({ retries: 1 });
  /** The first frame of the scene takes tens of seconds on software GL while other jobs hold the CPU; `ready` waits up to 45 s, so the 30 s default ended the test first (T280). */
  test.slow();
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board (desk-board.spec.ts)");
  test.use({ viewport: { width: 1280, height: 800 } });

  test("that is restored draws the same desk and held sheets again", async ({ page }) => {
    const warnings: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "warning") warnings.push(message.text());
    });
    await signUp(page, uniqueEmail("desk-restore"));
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    await press(scene, "week");
    await expect(scene).toHaveAttribute("data-held", "week");
    await expect(scene).toHaveAttribute("data-anchors", /held:/);
    await page.waitForTimeout(1500);
    const before = await scene.screenshot();

    await forceContext(scene, "lose");
    await expect.poll(() => warnings.some((text) => text.startsWith("Desk: WebGL context lost"))).toBe(true);
    await page.waitForTimeout(1000);
    await forceContext(scene, "restore");

    await expect.poll(async () => (await scene.screenshot()).equals(before), { timeout: 10_000 }).toBe(true);
    await page.waitForTimeout(4000);
    await expect(scene).toHaveAttribute("data-desk-scene", "webgl");
    await expect(page.locator("[data-desk-failed]")).toHaveCount(0);
    await expect(scene).toHaveAttribute("data-held", "week");
  });

  test("that is not restored brings the shelves back", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-lost"));
    await page.goto("/");
    await ready(page);
    await forceContext(hero(page), "lose");
    await expect(hero(page)).toHaveAttribute("data-desk-scene", "webgl");
    await expect(page.locator("[data-desk-failed]")).toHaveAttribute("data-desk-failed", "context-lost", { timeout: 10_000 });
    await expect(page.getByRole("region", { name: "This week" })).toBeVisible();
    await expect(page.locator("[data-desk-scene] canvas")).toHaveCount(0);
  });

  test("that is lost a third time brings the shelves back however fast it returns", async ({ page }) => {
    const desk: string[] = [];
    page.on("console", (message) => {
      if (message.text().startsWith("Desk:")) desk.push(message.text());
    });
    await signUp(page, uniqueEmail("desk-thrice"));
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    for (let loss = 1; loss <= 2; loss++) {
      await forceContext(scene, "lose");
      await forceContext(scene, "restore");
      await expect(scene).toHaveAttribute("data-desk-scene", "webgl");
    }
    await expect(page.locator("[data-desk-failed]")).toHaveCount(0);
    await forceContext(scene, "lose");
    await expect(page.locator("[data-desk-failed]")).toHaveAttribute("data-desk-failed", "context-lost");
    await page.waitForTimeout(5000);
    expect(desk).toEqual([
      "Desk: WebGL context lost; waiting for it to come back.",
      "Desk: WebGL context lost 3 times; showing the shelves.",
    ]);
  });
});

test.describe("a cross-origin stylesheet on the page", { tag: "@visual" }, () => {
  test.describe.configure({ retries: 1 });
  /** The first frame of the scene takes tens of seconds on software GL while other jobs hold the CPU; `ready` waits up to 45 s, so the 30 s default ended the test first (T280). */
  test.slow();
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board (desk-board.spec.ts)");
  test.use({ viewport: { width: 1280, height: 800 } });

  test("does not stop the desk drawing", async ({ page }) => {
    const desk: string[] = [];
    page.on("console", (message) => {
      if (message.text().startsWith("Desk:")) desk.push(message.text());
    });
    await page.route("https://extension.cross-origin.test/**", (route) =>
      route.fulfill({ contentType: "text/css", body: "body { --injected: 1; }" }),
    );
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "https://extension.cross-origin.test/content.css";
        document.head.append(link);
      });
    });
    await signUp(page, uniqueEmail("desk-cross-origin"));
    await page.goto("/");
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.styleSheets).some((sheet) => sheet.href?.startsWith("https://extension.cross-origin.test/")),
        ),
      )
      .toBe(true);
    await ready(page);
    await expect(page.locator("[data-desk-failed]")).toHaveCount(0);
    expect(desk).toEqual([]);
  });
});

test.describe("touch on a landscape tablet", { tag: "@visual" }, () => {
  test.describe.configure({ retries: 1 });
  /** The first frame of the scene takes tens of seconds on software GL while other jobs hold the CPU; `ready` waits up to 45 s, so the 30 s default ended the test first (T280). */
  test.slow();
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board (desk-board.spec.ts)");
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  test("a tap picks a pile up and a sideways swipe sifts it", async ({ page }) => {
    await signUp(page, uniqueEmail("desk-touch"));
    const { anagram } = await twoInProgress(page);
    await page.goto("/");
    await ready(page);
    const scene = hero(page);
    await scene.scrollIntoViewIfNeeded();
    const box = (await scene.boundingBox())!;
    const pile = await anchor(scene, "continue");
    await page.touchscreen.tap(box.x + pile.x, box.y + pile.y);
    await expect(scene).toHaveAttribute("data-held", "continue");

    const client = await page.context().newCDPSession(page);
    const y = box.y + box.height / 2;
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    await touch("touchStart", box.x + box.width * 0.7);
    for (const f of [0.6, 0.5, 0.4]) await touch("touchMove", box.x + box.width * f);
    await touch("touchEnd", 0);
    await expect(page.locator("[data-desk-status]")).toContainText(`${anagram.title}, sheet 2 of 2`);
  });
});

test("the scene chunk is not in the page's first scripts", async ({ page, request, isMobile }) => {
  test.skip(isMobile, "phones have the drawing board (desk-board.spec.ts)");
  await signUp(page, uniqueEmail("desk-chunk"));
  const html = await (await page.request.get("/")).text();
  const scripts = [...new Set(html.match(/\/_next\/static\/(?:immutable\/)?chunks\/[\w./-]+\.js/g))];
  expect(scripts.length).toBeGreaterThan(0);
  for (const script of scripts) {
    expect((await (await request.get(script)).text()).includes(THREE_MARKER), script).toBe(false);
  }
});

for (const [name, use] of [
  ["reduced motion", { reducedMotion: "reduce" }],
  ["WebGL 1 only", {}],
] as const) {
  test(`with ${name} the shelves stay and three.js is never fetched`, async ({ page, isMobile }) => {
    test.skip(isMobile, "the phone cases are in desk-board.spec.ts");
    await page.emulateMedia(use);
    if (name === "WebGL 1 only") {
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          if (type === "webgl2") return null;
          return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
        } as typeof original;
      });
    }
    const three = threeRequests(page);
    await signUp(page, uniqueEmail("desk-fallback"));
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Continue" })).toBeVisible();
    await page.waitForTimeout(2000);
    await expect(page.locator('[data-desk-scene="webgl"]')).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Continue", exact: true })).toBeHidden();
    expect(three).toEqual([]);
  });
}

test("the scene draws on a machine without the fallback faces' local font", { tag: "@visual" }, async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have the drawing board (desk-board.spec.ts)");
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = ["Josefin Sans Fallback", "Jost Fallback"]
        .map((family) => `@font-face{font-family:"${family}";src:local("No Such Font Installed")}`)
        .join("");
      document.head.append(style);
    });
  });
  await signUp(page, uniqueEmail("desk-fonts"));
  await page.goto("/");
  await ready(page);
});

test("a wood texture that fails to load brings the shelves back", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have the drawing board (desk-board.spec.ts)");
  await page.route("**/textures/wood/**", (route) => route.abort());
  await signUp(page, uniqueEmail("desk-wood"));
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Today" })).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('[data-desk-scene="webgl"]')).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Today", exact: true })).toBeHidden();
});

/**
 * The scene's first frame lands on the hero's still in place (T284): the same box, no layout shift across the swap,
 * and the still out of sight once the scene has faded in. Waits for the scene, so @visual.
 */
test.describe("the scene replaces the holding still", { tag: "@visual" }, () => {
  test.describe.configure({ retries: 1 });
  test.slow();

  for (const path of ["/", "/casebook"] as const) {
    test(`with no layout shift on ${path}`, async ({ page }) => {
      await page.addInitScript(() => {
        const shifts = { value: 0 };
        Object.assign(window, { __shifts: shifts });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
            if (!entry.hadRecentInput) shifts.value += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await signUp(page, uniqueEmail("desk-swap"));
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const still = page.locator("[data-scene-poster]:visible");
      const scene = page.locator("[data-desk-scene], [data-board-scene]").locator("visible=true");
      await expect(still).toHaveCount(1);
      const before = (await scene.boundingBox())!;
      await expect(page.locator("[data-desk-scene=webgl]:visible, [data-board-scene=webgl]:visible")).toHaveCount(1, { timeout: 60_000 });
      await expect(still).toHaveCount(0);
      expect((await scene.boundingBox())!).toEqual(before);
      const shifted = await page.evaluate(() => (window as unknown as { __shifts: { value: number } }).__shifts.value);
      expect(shifted).toBe(0);
    });
  }
});
