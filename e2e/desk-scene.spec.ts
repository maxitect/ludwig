import { expect, type Locator, type Page, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers/auth";
import { anagramPuzzle, sudokuPuzzle } from "./helpers/content";
import { openPuzzle, typeAnagram } from "./helpers/solve";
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

const hero = (page: Page) => page.locator("main [data-desk-scene]");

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

/** The scene-interaction specs wait for the scene to draw, so they are @visual: local only, never in CI (T222). */
test.describe("the working desk", { tag: "@visual" }, () => {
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

});

test.describe("a lost WebGL context", { tag: "@visual" }, () => {
  test.slow();
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board (desk-board.spec.ts)");
  test.use({ viewport: { width: 1280, height: 800 } });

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

});

test.describe("a page that is not as served", { tag: "@visual" }, () => {
  test.slow();
  test.skip(({ isMobile }) => isMobile, "phones have the drawing board (desk-board.spec.ts)");
  test.use({ viewport: { width: 1280, height: 800 } });

  test("a cross-origin stylesheet and a missing local font do not stop the desk drawing", async ({ page }) => {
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
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = ["Josefin Sans Fallback", "Jost Fallback"]
          .map((family) => `@font-face{font-family:"${family}";src:local("No Such Font Installed")}`)
          .join("");
        document.head.append(style);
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
    // Time is what is tested: the chunk would be asked for after hydration.
    await page.waitForTimeout(2000);
    await expect(page.locator('[data-desk-scene="webgl"]')).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Continue", exact: true })).toBeHidden();
    expect(three).toEqual([]);
  });
}

test("a wood texture that fails to load brings the shelves back", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have the drawing board (desk-board.spec.ts)");
  await page.route("**/textures/wood/**", (route) => route.abort());
  await signUp(page, uniqueEmail("desk-wood"));
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Today" })).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('[data-desk-scene="webgl"]')).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Today", exact: true })).toBeHidden();
});

